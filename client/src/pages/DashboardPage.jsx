import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import {
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import {
  addTaskAttachment,
  createProject,
  createTask,
  deleteTask,
  deleteTaskAttachment,
  fetchAdminUsers,
  fetchDashboardSummary,
  fetchDevelopers,
  fetchProjects,
  fetchTasks,
  updateProject,
  updateTask,
  updateUserRole,
  updateUserStatus
} from '../api/client.js';
import { AdminUsersPanel } from '../components/AdminUsersPanel.jsx';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard.jsx';
import { FilterToolbar } from '../components/FilterToolbar.jsx';
import { KanbanBoard } from '../components/KanbanBoard.jsx';
import { KpiSummaryBar } from '../components/KpiSummaryBar.jsx';
import { PdfPreviewModal } from '../components/PdfPreviewModal.jsx';
import { ProjectModal } from '../components/ProjectModal.jsx';
import { ProjectSidebar } from '../components/ProjectSidebar.jsx';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer.jsx';
import { TaskModal } from '../components/TaskModal.jsx';
import { TaskTable } from '../components/TaskTable.jsx';
import { TopBar } from '../components/TopBar.jsx';
import { PROJECT_STATUSES, PROJECT_STATUS_META } from '../constants/taskOptions.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUpdatedTaskHighlights } from '../hooks/useUpdatedTaskHighlights.js';
import { exportTasksToCsv } from '../utils/csvExport.js';
import { isTaskOverdue } from '../utils/formatters.js';

const POLL_INTERVAL_MS = 3000;
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2 };

export function DashboardPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isDeveloper = user?.role === 'developer';
  const isAdmin = user?.role === 'admin';
  const isManagerOrAdmin = user?.role === 'manager' || isAdmin;

  const initialViewParam = searchParams.get('view');
  const initialDisplayMode = ['board', 'table', 'analytics'].includes(initialViewParam)
    ? initialViewParam
    : 'board';
  const initialProjectParam = searchParams.get('project') || 'all';
  const initialTaskParam = searchParams.get('task') || null;

  const [adminTab, setAdminTab] = useState('monitoring');
  const [isLiveSync, setIsLiveSync] = useState(false);
  const [displayMode, setDisplayMode] = useState(initialDisplayMode);
  const [selectedDeveloperId, setSelectedDeveloperId] = useState('all');
  const [selectedProjectId, setSelectedProjectId] = useState(initialProjectParam);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState('updated');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [drawerTaskId, setDrawerTaskId] = useState(initialTaskParam);

  const syncUrlState = useCallback(
    ({ nextProject, nextTask, nextView }) => {
      const nextParams = new URLSearchParams(searchParams);
      if (nextProject !== undefined) {
        if (nextProject && nextProject !== 'all') {
          nextParams.set('project', nextProject);
        } else {
          nextParams.delete('project');
        }
      }
      if (nextTask !== undefined) {
        if (nextTask) {
          nextParams.set('task', nextTask);
        } else {
          nextParams.delete('task');
        }
      }
      if (nextView !== undefined) {
        if (nextView && nextView !== 'board') {
          nextParams.set('view', nextView);
        } else {
          nextParams.delete('view');
        }
      }
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleSelectProject = (projectId) => {
    setSelectedProjectId(projectId);
    syncUrlState({ nextProject: projectId });
  };

  const handleDisplayModeChange = (mode) => {
    setDisplayMode(mode);
    syncUrlState({ nextView: mode });
  };

  const handleOpenTaskDrawer = (taskId) => {
    setDrawerTaskId(taskId);
    syncUrlState({ nextTask: taskId });
  };

  const handleCloseTaskDrawer = () => {
    setDrawerTaskId(null);
    syncUrlState({ nextTask: null });
  };
  const [modalError, setModalError] = useState('');
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [adminError, setAdminError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState('');

  const developerScope = isManagerOrAdmin ? selectedDeveloperId : 'self';

  const projectsQuery = useQuery({
    queryKey: ['projects', user?.userId, developerScope],
    queryFn: () =>
      fetchProjects(isManagerOrAdmin ? { developerId: selectedDeveloperId } : {}),
    refetchInterval: isLiveSync ? POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: isLiveSync,
    refetchOnWindowFocus: isLiveSync
  });

  const tasksQuery = useQuery({
    queryKey: [
      'tasks',
      user?.userId,
      developerScope,
      selectedProjectId,
      statusFilter,
      priorityFilter,
      search
    ],
    queryFn: () =>
      fetchTasks({
        developerId: isManagerOrAdmin ? selectedDeveloperId : undefined,
        projectId: selectedProjectId,
        status: statusFilter,
        priority: priorityFilter,
        search
      }),
    refetchInterval: isLiveSync ? POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: isLiveSync,
    refetchOnWindowFocus: isLiveSync
  });

  const summaryQuery = useQuery({
    queryKey: ['summary', user?.userId, developerScope, selectedProjectId],
    queryFn: () =>
      fetchDashboardSummary({
        developerId: isManagerOrAdmin ? selectedDeveloperId : undefined,
        projectId: selectedProjectId
      }),
    refetchInterval: isLiveSync ? POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: isLiveSync,
    refetchOnWindowFocus: isLiveSync
  });

  const developersQuery = useQuery({
    queryKey: ['developers', user?.userId],
    queryFn: fetchDevelopers,
    enabled: isManagerOrAdmin,
    refetchInterval: isLiveSync ? POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: isLiveSync,
    refetchOnWindowFocus: isLiveSync
  });

  const adminUsersQuery = useQuery({
    queryKey: ['admin-users', user?.userId],
    queryFn: fetchAdminUsers,
    enabled: isAdmin && adminTab === 'users',
    refetchInterval: isLiveSync ? POLL_INTERVAL_MS : false,
    refetchOnWindowFocus: isLiveSync
  });

  const projects = projectsQuery.data || [];
  const rawTasks = tasksQuery.data || [];
  const developers = developersQuery.data || [];
  const adminUsers = adminUsersQuery.data || [];

  const visibleTasks = useMemo(() => {
    const filtered = overdueOnly
      ? rawTasks.filter((task) => isTaskOverdue(task.dueDate, task.status))
      : rawTasks;

    const sorted = [...filtered];
    if (sortBy === 'priority') {
      sorted.sort(
        (a, b) =>
          (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9)
      );
    } else if (sortBy === 'dueDate') {
      sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (sortBy === 'key') {
      sorted.sort((a, b) => a.key.localeCompare(b.key));
    } else {
      sorted.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }
    return sorted;
  }, [rawTasks, overdueOnly, sortBy]);

  const scopeKey = `${developerScope}|${selectedProjectId}|${statusFilter}|${priorityFilter}|${search}|${overdueOnly}|${sortBy}`;
  const highlightedIds = useUpdatedTaskHighlights(visibleTasks, scopeKey);

  const totalProjectTasks = useMemo(
    () => projects.reduce((sum, proj) => sum + (proj.taskCount || 0), 0),
    [projects]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const liveDrawerTask = useMemo(() => {
    if (!drawerTaskId) return null;
    return rawTasks.find((t) => t._id === drawerTaskId) || null;
  }, [drawerTaskId, rawTasks]);

  const invalidateDashboard = () => {
    queryClient.invalidateQueries({ queryKey: ['projects'] });
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['summary'] });
  };

  const createProjectMutation = useMutation({
    mutationFn: createProject,
    onSuccess: (created) => {
      setModalError('');
      setProjectModalOpen(false);
      setEditingProject(null);
      handleSelectProject(created._id);
      invalidateDashboard();
    },
    onError: (err) => {
      setModalError(err.message);
    }
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ id, payload }) => updateProject(id, payload),
    onSuccess: () => {
      setModalError('');
      setProjectModalOpen(false);
      setEditingProject(null);
      invalidateDashboard();
    },
    onError: (err) => {
      setModalError(err.message);
    }
  });

  const createTaskMutation = useMutation({
    mutationFn: createTask,
    onSuccess: () => {
      setModalError('');
      setTaskModalOpen(false);
      setEditingTask(null);
      invalidateDashboard();
    },
    onError: (err) => {
      setModalError(err.message);
    }
  });

  const updateTaskMutation = useMutation({
    mutationFn: ({ id, payload }) => updateTask(id, payload),
    onSuccess: () => {
      setModalError('');
      setTaskModalOpen(false);
      setEditingTask(null);
      invalidateDashboard();
    },
    onError: (err) => {
      setModalError(err.message);
    }
  });

  const deleteTaskMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      invalidateDashboard();
    }
  });

  const handleSaveTaskAttachment = async (taskId, metadata) => {
    await addTaskAttachment(taskId, metadata);
    invalidateDashboard();
  };

  const handleDeleteTaskAttachment = async (taskId, attachmentId) => {
    await deleteTaskAttachment(taskId, attachmentId);
    invalidateDashboard();
  };

  const liveEditingTask = useMemo(() => {
    if (!editingTask) return null;
    return rawTasks.find((t) => t._id === editingTask._id) || editingTask;
  }, [editingTask, rawTasks]);

  const handleAdminRoleChange = async (targetUserId, nextRole) => {
    setAdminError('');
    setUpdatingUserId(targetUserId);
    try {
      await updateUserRole(targetUserId, nextRole);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['developers'] });
    } catch (err) {
      setAdminError(err.message || 'Failed to update role');
    } finally {
      setUpdatingUserId('');
    }
  };

  const handleAdminStatusToggle = async (targetUserId, nextActive) => {
    setAdminError('');
    setUpdatingUserId(targetUserId);
    try {
      await updateUserStatus(targetUserId, nextActive);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['developers'] });
    } catch (err) {
      setAdminError(err.message || 'Failed to update account status');
    } finally {
      setUpdatingUserId('');
    }
  };

  const handleStatusChange = (taskId, nextStatus) => {
    if (!isDeveloper) return;
    updateTaskMutation.mutate({
      id: taskId,
      payload: { status: nextStatus }
    });
  };

  const handleDeleteTask = (task) => {
    if (!isDeveloper) return;
    if (window.confirm(`Delete task ${task.key} ("${task.title}")?`)) {
      if (drawerTaskId === task._id) {
        handleCloseTaskDrawer();
      }
      deleteTaskMutation.mutate(task._id);
    }
  };

  const handleTaskSubmit = (payload) => {
    if (editingTask) {
      updateTaskMutation.mutate({ id: editingTask._id, payload });
    } else {
      createTaskMutation.mutate(payload);
    }
  };

  const handleProjectSubmit = (payload) => {
    if (editingProject) {
      updateProjectMutation.mutate({ id: editingProject._id, payload });
    } else {
      createProjectMutation.mutate(payload);
    }
  };

  const handleProjectStatusChange = (projectId, nextStatus) => {
    if (!isDeveloper) return;
    updateProjectMutation.mutate({
      id: projectId,
      payload: { status: nextStatus }
    });
  };

  const handleToggleLiveSync = () => {
    setIsLiveSync((prev) => {
      const next = !prev;
      if (next) {
        queryClient.invalidateQueries();
      }
      return next;
    });
  };

  const handleManualSync = () => {
    queryClient.invalidateQueries();
  };

  const lastSyncedAt = Math.max(
    projectsQuery.dataUpdatedAt || 0,
    tasksQuery.dataUpdatedAt || 0,
    summaryQuery.dataUpdatedAt || 0
  );

  const isFetching =
    projectsQuery.isFetching ||
    tasksQuery.isFetching ||
    summaryQuery.isFetching ||
    adminUsersQuery.isFetching;

  const hasError =
    projectsQuery.isError || tasksQuery.isError || summaryQuery.isError;

  const showUsersTab = isAdmin && adminTab === 'users';

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900">
      <TopBar
        user={user}
        adminTab={adminTab}
        onAdminTabChange={setAdminTab}
        isLiveSync={isLiveSync}
        onToggleLiveSync={handleToggleLiveSync}
        onManualSync={handleManualSync}
        lastSyncedAt={lastSyncedAt}
        isFetching={isFetching}
        onOpenNewProject={() => {
          setModalError('');
          setEditingProject(null);
          setProjectModalOpen(true);
        }}
        onOpenNewTask={() => {
          setModalError('');
          setEditingTask(null);
          setTaskModalOpen(true);
        }}
        onLogout={logout}
      />

      {showUsersTab ? (
        <main className="mx-auto max-w-[1640px] px-4 py-6 sm:px-6">
          <AdminUsersPanel
            users={adminUsers}
            currentUserId={user?.userId}
            isLoading={adminUsersQuery.isLoading}
            onChangeRole={handleAdminRoleChange}
            onToggleStatus={handleAdminStatusToggle}
            updatingUserId={updatingUserId}
            error={adminError}
          />
        </main>
      ) : (
        <main className="mx-auto flex max-w-[1640px] gap-6 px-4 py-6 sm:px-6">
          <ProjectSidebar
            projects={projects}
            selectedProjectId={selectedProjectId}
            onSelectProject={handleSelectProject}
            totalTaskCount={totalProjectTasks}
            showDeveloperBadge={isManagerOrAdmin}
            isDeveloper={isDeveloper}
            onEditProject={(project) => {
              setModalError('');
              setEditingProject(project);
              setProjectModalOpen(true);
            }}
          />

          <div className="min-w-0 flex-1 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  {selectedProject
                    ? `${selectedProject.code} — ${selectedProject.name}`
                    : isDeveloper
                      ? 'My Projects Overview'
                      : 'Team Projects Overview'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isDeveloper
                    ? 'Private workspace — click any task title to inspect full notes, links, and deliverables.'
                    : 'Read-only live monitoring across all developers. Updated cards pulse blue automatically.'}
                </p>
              </div>

              {selectedProject && (
                <div className="flex items-center gap-2">
                  {isDeveloper ? (
                    <>
                      <select
                        aria-label="Project Status"
                        value={selectedProject.status}
                        onChange={(e) =>
                          handleProjectStatusChange(selectedProject._id, e.target.value)
                        }
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                          PROJECT_STATUS_META[selectedProject.status] ||
                          PROJECT_STATUS_META.Active
                        }`}
                      >
                        {PROJECT_STATUSES.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setModalError('');
                          setEditingProject(selectedProject);
                          setProjectModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-slate-500" />
                        Edit Project
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-xl border px-3 py-1 text-xs font-semibold ${
                        PROJECT_STATUS_META[selectedProject.status] ||
                        PROJECT_STATUS_META.Active
                      }`}
                    >
                      {selectedProject.status}
                    </span>
                  )}
                </div>
              )}
            </div>

            {hasError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Unable to load dashboard data. Verify the backend API is running and your session is active.
              </div>
            )}

            <KpiSummaryBar
              summary={summaryQuery.data}
              isLoading={summaryQuery.isLoading}
            />

            <FilterToolbar
              projects={projects}
              selectedProjectId={selectedProjectId}
              onSelectProject={handleSelectProject}
              showDeveloperFilter={isManagerOrAdmin}
              developers={developers}
              selectedDeveloperId={selectedDeveloperId}
              onSelectDeveloper={(devId) => {
                setSelectedDeveloperId(devId);
                handleSelectProject('all');
              }}
              search={search}
              onSearchChange={setSearch}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              overdueOnly={overdueOnly}
              onOverdueOnlyChange={setOverdueOnly}
              sortBy={sortBy}
              onSortByChange={setSortBy}
              displayMode={displayMode}
              onDisplayModeChange={handleDisplayModeChange}
              canManage={isDeveloper}
              taskCount={visibleTasks.length}
              onExportCsv={() =>
                exportTasksToCsv(
                  visibleTasks,
                  selectedProject ? selectedProject.code : 'all-projects'
                )
              }
            />

            {tasksQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((col) => (
                  <div
                    key={col}
                    className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/60"
                  />
                ))}
              </div>
            ) : displayMode === 'analytics' ? (
              <AnalyticsDashboard
                projects={projects}
                tasks={visibleTasks}
                developers={developers}
                selectedProjectId={selectedProjectId}
                showDeveloperBadge={isManagerOrAdmin}
                onOpenProject={(projectId, targetView = 'board') => {
                  setSelectedProjectId(projectId);
                  setDisplayMode(targetView);
                  syncUrlState({ nextProject: projectId, nextView: targetView });
                }}
                onOpenTask={(taskId) => handleOpenTaskDrawer(taskId)}
                onFilterByStatus={(status) => {
                  setStatusFilter(status);
                  setDisplayMode('board');
                  syncUrlState({ nextView: 'board' });
                }}
                onFilterByPriority={(priority) => {
                  setPriorityFilter(priority);
                  setDisplayMode('board');
                  syncUrlState({ nextView: 'board' });
                }}
                onFilterOverdue={() => {
                  setOverdueOnly(true);
                  setDisplayMode('table');
                  syncUrlState({ nextView: 'table' });
                }}
                onFilterByDeveloper={(devId) => {
                  setSelectedDeveloperId(devId);
                  setSelectedProjectId('all');
                  setDisplayMode('board');
                  syncUrlState({ nextProject: 'all', nextView: 'board' });
                }}
                onResetToAllProjects={() => handleSelectProject('all')}
              />
            ) : displayMode === 'board' ? (
              <KanbanBoard
                tasks={visibleTasks}
                isDeveloper={isDeveloper}
                showDeveloperBadge={isManagerOrAdmin}
                highlightedIds={highlightedIds}
                onStatusChange={handleStatusChange}
                onEditTask={(task) => {
                  setModalError('');
                  setEditingTask(task);
                  setTaskModalOpen(true);
                }}
                onDeleteTask={handleDeleteTask}
                onOpenDetails={(task) => handleOpenTaskDrawer(task._id)}
                onSaveAttachment={handleSaveTaskAttachment}
                onDeleteAttachment={handleDeleteTaskAttachment}
                onPreviewPdf={setPreviewAttachment}
              />
            ) : (
              <TaskTable
                tasks={visibleTasks}
                isDeveloper={isDeveloper}
                showDeveloperBadge={isManagerOrAdmin}
                highlightedIds={highlightedIds}
                onStatusChange={handleStatusChange}
                onEditTask={(task) => {
                  setModalError('');
                  setEditingTask(task);
                  setTaskModalOpen(true);
                }}
                onDeleteTask={handleDeleteTask}
                onOpenDetails={(task) => handleOpenTaskDrawer(task._id)}
                onSaveAttachment={handleSaveTaskAttachment}
                onDeleteAttachment={handleDeleteTaskAttachment}
                onPreviewPdf={setPreviewAttachment}
              />
            )}
          </div>
        </main>
      )}

      {isDeveloper && (
        <>
          <ProjectModal
            isOpen={projectModalOpen}
            onClose={() => {
              setProjectModalOpen(false);
              setEditingProject(null);
            }}
            onSubmit={handleProjectSubmit}
            initialProject={editingProject}
            isSubmitting={
              createProjectMutation.isPending || updateProjectMutation.isPending
            }
            error={modalError}
          />

          <TaskModal
            isOpen={taskModalOpen}
            onClose={() => {
              setTaskModalOpen(false);
              setEditingTask(null);
            }}
            onSubmit={handleTaskSubmit}
            projects={projects}
            initialTask={liveEditingTask}
            defaultProjectName={selectedProject?.name || ''}
            isSubmitting={
              createTaskMutation.isPending || updateTaskMutation.isPending
            }
            error={modalError}
            onSaveAttachment={handleSaveTaskAttachment}
            onDeleteAttachment={handleDeleteTaskAttachment}
            onPreviewPdf={setPreviewAttachment}
          />
        </>
      )}

      <TaskDetailDrawer
        task={liveDrawerTask}
        isDeveloper={isDeveloper}
        showDeveloperBadge={isManagerOrAdmin}
        onClose={handleCloseTaskDrawer}
        onStatusChange={handleStatusChange}
        onEdit={(task) => {
          setModalError('');
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={handleDeleteTask}
        onSaveAttachment={handleSaveTaskAttachment}
        onDeleteAttachment={handleDeleteTaskAttachment}
        onPreviewPdf={setPreviewAttachment}
      />

      <PdfPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  );
}
