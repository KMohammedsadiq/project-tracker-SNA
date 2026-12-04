import { useMemo, useState } from 'react';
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
import { FilterToolbar } from '../components/FilterToolbar.jsx';
import { KanbanBoard } from '../components/KanbanBoard.jsx';
import { KpiSummaryBar } from '../components/KpiSummaryBar.jsx';
import { PdfPreviewModal } from '../components/PdfPreviewModal.jsx';
import { ProjectModal } from '../components/ProjectModal.jsx';
import { ProjectSidebar } from '../components/ProjectSidebar.jsx';
import { TaskModal } from '../components/TaskModal.jsx';
import { TaskTable } from '../components/TaskTable.jsx';
import { TopBar } from '../components/TopBar.jsx';
import { PROJECT_STATUSES, PROJECT_STATUS_META } from '../constants/taskOptions.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useUpdatedTaskHighlights } from '../hooks/useUpdatedTaskHighlights.js';
import { exportTasksToCsv } from '../utils/csvExport.js';

const POLL_INTERVAL_MS = 3000;

export function DashboardPage() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();

  const isDeveloper = user?.role === 'developer';
  const isAdmin = user?.role === 'admin';
  const isManagerOrAdmin = user?.role === 'manager' || isAdmin;

  const [adminTab, setAdminTab] = useState('monitoring');
  const [displayMode, setDisplayMode] = useState('board');
  const [selectedDeveloperId, setSelectedDeveloperId] = useState('all');
  const [selectedProjectId, setSelectedProjectId] = useState('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalError, setModalError] = useState('');
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [adminError, setAdminError] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState('');

  const developerScope = isManagerOrAdmin ? selectedDeveloperId : 'self';

  const projectsQuery = useQuery({
    queryKey: ['projects', user?.userId, developerScope],
    queryFn: () =>
      fetchProjects(isManagerOrAdmin ? { developerId: selectedDeveloperId } : {}),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true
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
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true
  });

  const summaryQuery = useQuery({
    queryKey: ['summary', user?.userId, developerScope, selectedProjectId],
    queryFn: () =>
      fetchDashboardSummary({
        developerId: isManagerOrAdmin ? selectedDeveloperId : undefined,
        projectId: selectedProjectId
      }),
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true
  });

  const developersQuery = useQuery({
    queryKey: ['developers', user?.userId],
    queryFn: fetchDevelopers,
    enabled: isManagerOrAdmin,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true
  });

  const adminUsersQuery = useQuery({
    queryKey: ['admin-users', user?.userId],
    queryFn: fetchAdminUsers,
    enabled: isAdmin && adminTab === 'users',
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: true
  });

  const projects = projectsQuery.data || [];
  const tasks = tasksQuery.data || [];
  const developers = developersQuery.data || [];
  const adminUsers = adminUsersQuery.data || [];

  const scopeKey = `${developerScope}|${selectedProjectId}|${statusFilter}|${priorityFilter}|${search}`;
  const highlightedIds = useUpdatedTaskHighlights(tasks, scopeKey);

  const totalProjectTasks = useMemo(
    () => projects.reduce((sum, proj) => sum + (proj.taskCount || 0), 0),
    [projects]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p._id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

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
      setSelectedProjectId(created._id);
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
    return tasks.find((t) => t._id === editingTask._id) || editingTask;
  }, [editingTask, tasks]);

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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        user={user}
        adminTab={adminTab}
        onAdminTabChange={setAdminTab}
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
        <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6">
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
        <main className="mx-auto flex max-w-[1600px] gap-6 px-4 py-6 sm:px-6">
          <ProjectSidebar
            projects={projects}
            selectedProjectId={selectedProjectId}
            onSelectProject={setSelectedProjectId}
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
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                  {selectedProject
                    ? `${selectedProject.code} — ${selectedProject.name}`
                    : isDeveloper
                      ? 'My Projects Overview'
                      : 'Team Projects Overview'}
                </h2>
                <p className="text-xs text-slate-500">
                  {isDeveloper
                    ? 'Private developer workspace. Drag cards, update tasks, and attach PDF/Excel/PPT files per task.'
                    : 'Read-only live monitoring across all developers. Updated items pulse blue automatically.'}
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
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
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
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-slate-500" />
                        Edit Project
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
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
              onSelectProject={setSelectedProjectId}
              showDeveloperFilter={isManagerOrAdmin}
              developers={developers}
              selectedDeveloperId={selectedDeveloperId}
              onSelectDeveloper={(devId) => {
                setSelectedDeveloperId(devId);
                setSelectedProjectId('all');
              }}
              search={search}
              onSearchChange={setSearch}
              priorityFilter={priorityFilter}
              onPriorityFilterChange={setPriorityFilter}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              displayMode={displayMode}
              onDisplayModeChange={setDisplayMode}
              canManage={isDeveloper}
              taskCount={tasks.length}
              onExportCsv={() =>
                exportTasksToCsv(
                  tasks,
                  selectedProject ? selectedProject.code : 'all-projects'
                )
              }
            />

            {tasksQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((col) => (
                  <div
                    key={col}
                    className="h-72 animate-pulse rounded-xl border border-slate-200 bg-slate-200/60"
                  />
                ))}
              </div>
            ) : displayMode === 'board' ? (
              <KanbanBoard
                tasks={tasks}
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
                onSaveAttachment={handleSaveTaskAttachment}
                onDeleteAttachment={handleDeleteTaskAttachment}
                onPreviewPdf={setPreviewAttachment}
              />
            ) : (
              <TaskTable
                tasks={tasks}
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

      <PdfPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  );
}
