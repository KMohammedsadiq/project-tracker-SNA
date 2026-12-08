import { useState } from 'react';
import {
  AlertOctagon,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  FolderKanban,
  Link2,
  Pencil,
  StickyNote,
  Trash2,
  X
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

export function TaskDetailDrawer({
  task,
  isDeveloper,
  showDeveloperBadge,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!task) return null;

  const handleCopyTaskLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('project');
    url.searchParams.set('task', task._id);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  const priorityStyle = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
  const statusStyle = STATUS_META[task.status] || STATUS_META['To Do'];
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const isBlocked = task.status === 'Blocked';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-700">
              {task.key}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityStyle.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dotClass}`} />
              {task.priority} Priority
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyTaskLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
            {isDeveloper && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(task);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onDelete(task);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail panel"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="sidebar-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div>
            <h2 className="text-lg leading-snug font-bold text-slate-900">
              {task.title}
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
              <div>
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Status
                </span>
                <div className="mt-1">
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
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dotClass}`} />
                      {task.status}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Project
                </span>
                <div className="mt-1.5 flex items-center gap-1.5 font-semibold text-slate-800">
                  <FolderKanban className="h-3.5 w-3.5 text-blue-600" />
                  <span>{task.projectName}</span>
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Due Date
                </span>
                <div
                  className={`mt-1.5 inline-flex items-center gap-1.5 font-medium ${
                    overdue ? 'font-semibold text-red-600' : 'text-slate-700'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formatDueDate(task.dueDate)}</span>
                  {overdue && (
                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                      Overdue
                    </span>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Last Updated
                </span>
                <div className="mt-1.5 inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatRelativeTime(task.updatedAt)}</span>
                </div>
              </div>

              {showDeveloperBadge && task.createdByName && (
                <div className="col-span-2 border-t border-slate-200/80 pt-2.5">
                  <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Assigned Developer
                  </span>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                      {getInitials(task.createdByName)}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {task.createdByName}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {isBlocked && (
            <div className="rounded-xl border border-red-200 border-l-4 border-l-red-500 bg-red-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-red-800 uppercase">
                <AlertOctagon className="h-4 w-4 text-red-600" />
                Active Blocker
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-red-900">
                {task.blockerNote || 'Blocked — awaiting resolution details'}
              </p>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <StickyNote className="h-3.5 w-3.5" />
              Notes
            </div>
            {task.notes ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
                {task.notes}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No notes added to this task.</p>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <Link2 className="h-3.5 w-3.5" />
              Links
            </div>
            {Array.isArray(task.links) && task.links.length > 0 ? (
              <div className="space-y-1.5">
                {task.links.map((link, idx) => (
                  <a
                    key={link._id || `${link.url}-${idx}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/50 px-3.5 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                  >
                    <span className="truncate">{link.label || link.url}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No external links attached.</p>
            )}
          </div>

          <div>
            <div className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
              Task Documents
            </div>
            <TaskAttachments
              taskId={task._id}
              attachments={task.attachments}
              isDeveloper={isDeveloper}
              onSaveAttachment={onSaveAttachment}
              onDeleteAttachment={onDeleteAttachment}
              onPreviewPdf={onPreviewPdf}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
