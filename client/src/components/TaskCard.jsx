import {
  AlertOctagon,
  Calendar,
  Clock,
  ExternalLink,
  GripVertical,
  Pencil,
  StickyNote,
  Trash2,
  User
} from 'lucide-react';
import {
  PRIORITY_META,
  STATUS_META,
  TASK_STATUSES
} from '../constants/taskOptions.js';
import {
  formatDueDate,
  formatRelativeTime,
  isTaskOverdue
} from '../utils/formatters.js';
import { TaskAttachments } from './TaskAttachments.jsx';

export function TaskCard({
  task,
  isDeveloper,
  showDeveloperBadge,
  isHighlighted,
  onStatusChange,
  onEdit,
  onDelete,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const priorityStyle = PRIORITY_META[task.priority] || PRIORITY_META.Medium;
  const statusStyle = STATUS_META[task.status] || STATUS_META['To Do'];
  const overdue = isTaskOverdue(task.dueDate, task.status);
  const isBlocked = task.status === 'Blocked';

  return (
    <article
      draggable={isDeveloper}
      onDragStart={(e) => {
        if (!isDeveloper) return;
        e.dataTransfer.setData('text/plain', task._id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={`group rounded-lg border bg-white p-3.5 shadow-xs transition ${
        isDeveloper ? 'cursor-grab active:cursor-grabbing' : ''
      } ${
        isHighlighted
          ? 'animate-task-pulse border-blue-400 ring-2 ring-blue-300'
          : isBlocked
            ? 'border-red-200 hover:border-red-300'
            : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {isDeveloper && (
            <GripVertical className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-400" />
          )}
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
            {task.key}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${priorityStyle.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dotClass}`} />
            {task.priority}
          </span>
        </div>

        {isDeveloper && (
          <div className="flex items-center gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => onEdit(task)}
              title="Edit task"
              aria-label={`Edit ${task.key}`}
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              title="Delete task"
              aria-label={`Delete ${task.key}`}
              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <h3 className="mt-2 text-sm leading-snug font-medium text-slate-900">
        {task.title}
      </h3>

      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
        <p className="text-[11px] font-medium text-slate-500">
          {task.projectName}
        </p>
        {showDeveloperBadge && task.createdByName && (
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
            <User className="h-2.5 w-2.5" />
            {task.createdByName}
          </span>
        )}
      </div>

      {isBlocked && (
        <div className="mt-2.5 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-800">
          <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
          <span className="leading-relaxed">
            {task.blockerNote || 'Blocked — awaiting resolution details'}
          </span>
        </div>
      )}

      {task.notes && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <p className="whitespace-pre-wrap leading-relaxed">{task.notes}</p>
        </div>
      )}

      {Array.isArray(task.links) && task.links.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {task.links.map((link, idx) => (
            <a
              key={link._id || `${link.url}-${idx}`}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={link.url}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-2 py-0.5 text-[11px] font-medium text-blue-700 transition hover:bg-blue-100"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{link.label || link.url}</span>
            </a>
          ))}
        </div>
      )}

      <TaskAttachments
        taskId={task._id}
        attachments={task.attachments}
        isDeveloper={isDeveloper}
        onSaveAttachment={onSaveAttachment}
        onDeleteAttachment={onDeleteAttachment}
        onPreviewPdf={onPreviewPdf}
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
        <div className="flex items-center gap-3 text-slate-500">
          <span
            className={`inline-flex items-center gap-1 ${
              overdue ? 'font-semibold text-red-600' : ''
            }`}
          >
            <Calendar className="h-3 w-3" />
            {formatDueDate(task.dueDate)}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Clock className="h-3 w-3" />
            {formatRelativeTime(task.updatedAt)}
          </span>
        </div>

        {isDeveloper ? (
          <select
            aria-label={`Status for ${task.key}`}
            value={task.status}
            onChange={(e) => onStatusChange(task._id, e.target.value)}
            className={`rounded-md border px-2 py-0.5 text-[11px] font-medium focus:outline-none ${statusStyle.badgeClass}`}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        ) : (
          <span
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusStyle.badgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dotClass}`} />
            {task.status}
          </span>
        )}
      </div>
    </article>
  );
}
