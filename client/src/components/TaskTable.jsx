import {
  AlertOctagon,
  ExternalLink,
  Pencil,
  StickyNote,
  Trash2
} from 'lucide-react';
import {
  PRIORITY_META,
  STATUS_META,
  TASK_STATUSES
} from '../constants/taskOptions.js';
import {
  formatDueDate,
  formatRelativeTime,
  getInitials,
  isTaskOverdue
} from '../utils/formatters.js';
import { TaskAttachments } from './TaskAttachments.jsx';

export function TaskTable({
  tasks,
  isDeveloper,
  showDeveloperBadge,
  highlightedIds,
  onStatusChange,
  onEditTask,
  onDeleteTask,
  onOpenDetails,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-14 text-center shadow-xs">
        <p className="text-sm font-semibold text-slate-800">
          No tasks match your current filters
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Adjust the search query, project selection, or status filters.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3.5 whitespace-nowrap">Key</th>
              <th className="px-4 py-3.5">Task &amp; Details</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Project</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Attachments</th>
              {showDeveloperBadge && (
                <th className="px-4 py-3.5 whitespace-nowrap">Developer</th>
              )}
              <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Priority</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Due Date</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Updated</th>
              {isDeveloper && (
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {tasks.map((task) => {
              const priorityStyle = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
              const statusStyle = STATUS_META[task.status] || STATUS_META['To Do'];
              const overdue = isTaskOverdue(task.dueDate, task.status);
              const isBlocked = task.status === 'Blocked';
              const isHighlighted = highlightedIds.has(task._id);

              return (
                <tr
                  key={task._id}
                  className={`transition ${
                    isHighlighted
                      ? 'animate-task-pulse bg-blue-50/80'
                      : isBlocked
                        ? 'bg-red-50/25 hover:bg-red-50/40'
                        : 'hover:bg-slate-50/80'
                  }`}
                >
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {task.key}
                    </span>
                  </td>

                  <td className="max-w-md px-4 py-3.5 align-top">
                    <button
                      type="button"
                      onClick={() => onOpenDetails && onOpenDetails(task)}
                      className="text-left text-[13.5px] font-semibold text-slate-900 transition hover:text-blue-700"
                    >
                      {task.title}
                    </button>
                    {isBlocked && (
                      <div className="mt-1.5 inline-flex items-start gap-1.5 rounded-lg border border-red-200/80 border-l-2 border-l-red-500 bg-red-50/80 px-2.5 py-1 text-xs text-red-800">
                        <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                        <span>
                          {task.blockerNote || 'Blocked — awaiting resolution details'}
                        </span>
                      </div>
                    )}
                    {task.notes && (
                      <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs text-slate-600">
                        <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="line-clamp-2 whitespace-pre-wrap">{task.notes}</span>
                      </div>
                    )}
                    {Array.isArray(task.links) && task.links.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {task.links.map((link, idx) => (
                          <a
                            key={link._id || `${link.url}-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={link.url}
                            className="inline-flex max-w-xs items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50/70 px-2 py-0.5 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="truncate">{link.label || link.url}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                        {task.projectCode}
                      </span>
                      <span className="text-xs font-medium text-slate-700">
                        {task.projectName}
                      </span>
                    </div>
                  </td>

                  <td className="min-w-[200px] max-w-xs px-4 py-3.5 align-top">
                    <TaskAttachments
                      taskId={task._id}
                      attachments={task.attachments}
                      isDeveloper={isDeveloper}
                      onSaveAttachment={onSaveAttachment}
                      onDeleteAttachment={onDeleteAttachment}
                      onPreviewPdf={onPreviewPdf}
                      compact
                    />
                  </td>

                  {showDeveloperBadge && (
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/70 py-0.5 pr-2.5 pl-1 text-xs font-medium text-indigo-800">
                        <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
                          {getInitials(task.createdByName)}
                        </span>
                        {task.createdByName || 'Unknown'}
                      </span>
                    </td>
                  )}

                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    {isDeveloper ? (
                      <select
                        aria-label={`Status for ${task.key}`}
                        value={task.status}
                        onChange={(e) => onStatusChange(task._id, e.target.value)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none ${statusStyle.badgeClass}`}
                      >
                        {TASK_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusStyle.badgeClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${statusStyle.dotClass}`}
                        />
                        {task.status}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityStyle.badgeClass}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dotClass}`}
                      />
                      {task.priority}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs whitespace-nowrap">
                    <span
                      className={
                        overdue ? 'font-semibold text-red-600' : 'text-slate-600'
                      }
                    >
                      {formatDueDate(task.dueDate)}
                    </span>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs whitespace-nowrap text-slate-500">
                    {formatRelativeTime(task.updatedAt)}
                  </td>

                  {isDeveloper && (
                    <td className="px-4 py-3.5 text-right align-top whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          title="Edit task"
                          aria-label={`Edit ${task.key}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task)}
                          title="Delete task"
                          aria-label={`Delete ${task.key}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
