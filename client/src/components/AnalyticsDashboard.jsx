import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertOctagon,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FolderKanban,
  LayoutGrid,
  Link2,
  ListChecks,
  Table2
} from 'lucide-react';
import {
  PRIORITY_META,
  PROJECT_STATUS_META,
  STATUS_META,
  TASK_PRIORITIES,
  TASK_STATUSES
} from '../constants/taskOptions.js';
import {
  formatDueDate,
  formatRelativeTime,
  getInitials,
  isTaskOverdue
} from '../utils/formatters.js';

const STATUS_RING_COLORS = {
  'To Do': '#94a3b8',
  'In Progress': '#3b82f6',
  Blocked: '#ef4444',
  Done: '#10b981'
};

const STATUS_BAR_CLASSES = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-blue-500',
  Blocked: 'bg-red-500',
  Done: 'bg-emerald-500'
};

const PRIORITY_BAR_CLASSES = {
  High: 'bg-rose-500',
  Medium: 'bg-amber-500',
  Low: 'bg-slate-400'
};

export function AnalyticsDashboard({
  projects,
  tasks,
  developers,
  selectedProjectId,
  showDeveloperBadge,
  onOpenProject,
  onOpenTask,
  onFilterByStatus,
  onFilterByPriority,
  onFilterOverdue,
  onFilterByDeveloper,
  onResetToAllProjects
}) {
  const [copiedId, setCopiedId] = useState('');

  const copyDirectLink = async (paramKey, id) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    url.searchParams.delete('task');
    url.searchParams.set(paramKey, id);
    if (paramKey === 'project') {
      url.searchParams.set('view', 'board');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedId(`${paramKey}-${id}`);
      setTimeout(() => {
        setCopiedId((prev) => (prev === `${paramKey}-${id}` ? '' : prev));
      }, 1800);
    } catch {
      setCopiedId('');
    }
  };

  const statusStats = useMemo(() => {
    const total = tasks.length;
    return TASK_STATUSES.map((status) => {
      const count = tasks.filter((t) => t.status === status).length;
      const pct = total === 0 ? 0 : Math.round((count / total) * 100);
      return { status, count, pct, color: STATUS_RING_COLORS[status] };
    });
  }, [tasks]);

  const priorityStats = useMemo(() => {
    const total = tasks.length;
    return TASK_PRIORITIES.map((priority) => {
      const count = tasks.filter((t) => t.priority === priority).length;
      const pct = total === 0 ? 0 : Math.round((count / total) * 100);
      return { priority, count, pct };
    });
  }, [tasks]);

  const overdueTasks = useMemo(
    () => tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)),
    [tasks]
  );

  const blockedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'Blocked'),
    [tasks]
  );

  const completionPct = useMemo(() => {
    if (tasks.length === 0) return 0;
    const done = tasks.filter((t) => t.status === 'Done').length;
    return Math.round((done / tasks.length) * 100);
  }, [tasks]);

  const projectBreakdown = useMemo(() => {
    const tasksByProject = new Map();
    for (const task of tasks) {
      const list = tasksByProject.get(task.projectId) || [];
      list.push(task);
      tasksByProject.set(task.projectId, list);
    }

    return projects.map((project) => {
      const projectTasks = tasksByProject.get(project._id) || [];
      const total = projectTasks.length > 0 ? projectTasks.length : project.taskCount || 0;
      const done = projectTasks.filter((t) => t.status === 'Done').length;
      const inProgress = projectTasks.filter((t) => t.status === 'In Progress').length;
      const blocked =
        projectTasks.length > 0
          ? projectTasks.filter((t) => t.status === 'Blocked').length
          : project.blockedCount || 0;
      const overdue = projectTasks.filter((t) =>
        isTaskOverdue(t.dueDate, t.status)
      ).length;
      const pct =
        projectTasks.length === 0 ? 0 : Math.round((done / projectTasks.length) * 100);

      return {
        ...project,
        total,
        done,
        inProgress,
        blocked,
        overdue,
        pct
      };
    });
  }, [projects, tasks, selectedProjectId]);

  const developerBreakdown = useMemo(() => {
    if (!showDeveloperBadge) return [];
    const map = new Map();
    for (const dev of developers) {
      map.set(dev._id, {
        _id: dev._id,
        name: dev.name,
        total: 0,
        inProgress: 0,
        blocked: 0,
        done: 0
      });
    }
    for (const task of tasks) {
      const devId = task.createdBy || 'unknown';
      const entry = map.get(devId) || {
        _id: devId,
        name: task.createdByName || 'Unknown',
        total: 0,
        inProgress: 0,
        blocked: 0,
        done: 0
      };
      entry.total += 1;
      if (task.status === 'In Progress') entry.inProgress += 1;
      if (task.status === 'Blocked') entry.blocked += 1;
      if (task.status === 'Done') entry.done += 1;
      map.set(devId, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [showDeveloperBadge, developers, tasks]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-5">
      {selectedProjectId !== 'all' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs text-blue-800">
          <span>
            Analytics is currently scoped to the selected project. Switch to All Projects to compare across your full portfolio.
          </span>
          <button
            type="button"
            onClick={onResetToAllProjects}
            className="rounded-lg bg-blue-600 px-3 py-1 font-semibold text-white transition hover:bg-blue-700"
          >
            View All Projects
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Task Status Distribution
              </h3>
              <p className="text-xs text-slate-500">
                Click any status to jump straight to its tasks on the board
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
              {tasks.length} total tasks
            </span>
          </div>

          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="14"
                />
                {tasks.length > 0 &&
                  statusStats.map((item) => {
                    if (item.count === 0) return null;
                    const segmentLength = (item.count / tasks.length) * circumference;
                    const dashArray = `${segmentLength} ${circumference - segmentLength}`;
                    const dashOffset = -cumulativeOffset;
                    cumulativeOffset += segmentLength;
                    return (
                      <circle
                        key={item.status}
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke={item.color}
                        strokeWidth="14"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        className="cursor-pointer transition-opacity hover:opacity-80"
                        onClick={() => onFilterByStatus(item.status)}
                      />
                    );
                  })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-slate-900 tabular-nums">
                  {completionPct}%
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                  Complete
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-3">
              {statusStats.map((item) => {
                const meta = STATUS_META[item.status];
                return (
                  <button
                    key={item.status}
                    type="button"
                    onClick={() => onFilterByStatus(item.status)}
                    className="group block w-full rounded-xl p-1.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-700 group-hover:text-blue-700">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        {item.status}
                      </span>
                      <span className="font-semibold text-slate-600 tabular-nums">
                        {item.count}{' '}
                        <span className="font-normal text-slate-400">
                          ({item.pct}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${STATUS_BAR_CLASSES[item.status]}`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Priority &amp; Attention Alerts
            </h3>
            <p className="text-xs text-slate-500">
              Click a priority or risk card to filter matching tasks
            </p>

            <div className="mt-4 space-y-3">
              {priorityStats.map((item) => {
                const pMeta = PRIORITY_META[item.priority];
                return (
                  <button
                    key={item.priority}
                    type="button"
                    onClick={() => onFilterByPriority(item.priority)}
                    className="group block w-full rounded-xl p-1.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-700 group-hover:text-blue-700">
                        <span className={`h-2 w-2 rounded-full ${pMeta.dotClass}`} />
                        {item.priority} Priority
                      </span>
                      <span className="font-semibold text-slate-600 tabular-nums">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${PRIORITY_BAR_CLASSES[item.priority]}`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onFilterByStatus('Blocked')}
              className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50/70 p-3 text-left transition hover:bg-red-100/70"
            >
              <div>
                <span className="text-[10px] font-bold tracking-wider text-red-700 uppercase">
                  Blocked
                </span>
                <p className="mt-0.5 text-xl font-bold text-red-700 tabular-nums">
                  {blockedTasks.length}
                </p>
              </div>
              <AlertOctagon className="h-5 w-5 text-red-500" />
            </button>

            <button
              type="button"
              onClick={onFilterOverdue}
              className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left transition hover:bg-amber-100/70"
            >
              <div>
                <span className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                  Overdue
                </span>
                <p className="mt-0.5 text-xl font-bold text-amber-800 tabular-nums">
                  {overdueTasks.length}
                </p>
              </div>
              <AlertCircle className="h-5 w-5 text-amber-600" />
            </button>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-blue-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Projects Directory &amp; Direct Links
              </h3>
              <p className="text-xs text-slate-500">
                Open any project directly in Board or Table view, or copy its shareable link
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
            {projectBreakdown.length} projects
          </span>
        </div>

        {projectBreakdown.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No projects created yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  {showDeveloperBadge && <th className="px-4 py-3">Owner</th>}
                  <th className="px-4 py-3">Tasks</th>
                  <th className="px-4 py-3">Blocked</th>
                  <th className="px-4 py-3">Completion</th>
                  <th className="px-5 py-3 text-right">Direct Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {projectBreakdown.map((proj) => {
                  const statusClass =
                    PROJECT_STATUS_META[proj.status] || PROJECT_STATUS_META.Active;
                  const isCopied = copiedId === `project-${proj._id}`;

                  return (
                    <tr key={proj._id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj._id, 'board')}
                          className="group inline-flex items-center gap-2 text-left"
                        >
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-700">
                            {proj.code}
                          </span>
                          <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 group-hover:underline">
                            {proj.name}
                          </span>
                        </button>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusClass}`}
                        >
                          {proj.status}
                        </span>
                      </td>

                      {showDeveloperBadge && (
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700">
                              {getInitials(proj.createdByName)}
                            </span>
                            {proj.createdByName}
                          </span>
                        </td>
                      )}

                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {proj.total}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {proj.blocked > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 tabular-nums">
                            <AlertOctagon className="h-3 w-3" />
                            {proj.blocked}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>

                      <td className="min-w-[140px] px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${proj.pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-slate-700 tabular-nums">
                            {proj.pct}%
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj._id, 'board')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <LayoutGrid className="h-3 w-3" />
                            Board
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProject(proj._id, 'table')}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Table2 className="h-3 w-3" />
                            Table
                          </button>
                          <button
                            type="button"
                            onClick={() => copyDirectLink('project', proj._id)}
                            title="Copy direct link to project"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Link</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showDeveloperBadge && developerBreakdown.length > 0 && (
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Developer Workload &amp; Status
              </h3>
              <p className="text-xs text-slate-500">
                Click any developer card to filter the dashboard to their projects and tasks
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {developerBreakdown.map((dev) => {
              const pct =
                dev.total === 0 ? 0 : Math.round((dev.done / dev.total) * 100);
              return (
                <button
                  key={dev._id}
                  type="button"
                  onClick={() => onFilterByDeveloper(dev._id)}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        {getInitials(dev.name)}
                      </span>
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {dev.name}
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-white p-1.5 ring-1 ring-slate-200/70">
                      <span className="block text-[10px] text-slate-400">Active</span>
                      <span className="font-bold text-blue-700 tabular-nums">
                        {dev.inProgress}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white p-1.5 ring-1 ring-slate-200/70">
                      <span className="block text-[10px] text-slate-400">Blocked</span>
                      <span
                        className={`font-bold tabular-nums ${
                          dev.blocked > 0 ? 'text-red-600' : 'text-slate-700'
                        }`}
                      >
                        {dev.blocked}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white p-1.5 ring-1 ring-slate-200/70">
                      <span className="block text-[10px] text-slate-400">Done</span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        {dev.done}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-semibold text-slate-600 tabular-nums">
                      {pct}% ({dev.total})
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Created Tasks &amp; Direct Links
              </h3>
              <p className="text-xs text-slate-500">
                Click any task to inspect its full details, attachments, notes, and links
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
            {tasks.length} tasks
          </span>
        </div>

        {tasks.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No tasks match the current filters.
          </div>
        ) : (
          <div className="sidebar-scroll max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
            {tasks.map((task) => {
              const statusStyle = STATUS_META[task.status] || STATUS_META['To Do'];
              const priorityStyle = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
              const overdue = isTaskOverdue(task.dueDate, task.status);
              const isCopied = copiedId === `task-${task._id}`;

              return (
                <div
                  key={task._id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition hover:bg-slate-50/80"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenTask(task._id)}
                        className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 hover:bg-blue-100 hover:text-blue-700"
                      >
                        {task.key}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenTask(task._id)}
                        className="truncate text-left text-sm font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                      >
                        {task.title}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => onOpenProject(task.projectId, 'board')}
                        className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <FolderKanban className="h-3 w-3" />
                        {task.projectName}
                      </button>

                      {showDeveloperBadge && task.createdByName && (
                        <span className="text-[11px] font-medium text-indigo-700">
                          · {task.createdByName}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {formatRelativeTime(task.updatedAt)}
                      </span>

                      {task.dueDate && (
                        <span
                          className={`text-[11px] ${
                            overdue ? 'font-semibold text-red-600' : ''
                          }`}
                        >
                          · Due {formatDueDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${priorityStyle.badgeClass}`}
                    >
                      {task.priority}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle.badgeClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dotClass}`} />
                      {task.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyDirectLink('task', task._id)}
                      title="Copy direct link to task"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3 w-3" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTask(task._id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Open
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
