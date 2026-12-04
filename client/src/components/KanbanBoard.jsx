import { useState } from 'react';
import { STATUS_META, TASK_STATUSES } from '../constants/taskOptions.js';
import { TaskCard } from './TaskCard.jsx';

export function KanbanBoard({
  tasks,
  isDeveloper,
  showDeveloperBadge,
  highlightedIds,
  onStatusChange,
  onEditTask,
  onDeleteTask,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const grouped = TASK_STATUSES.reduce((acc, status) => {
    acc[status] = tasks.filter((task) => task.status === status);
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => {
        const meta = STATUS_META[status];
        const columnTasks = grouped[status] || [];
        const isDragTarget = dragOverColumn === status;

        return (
          <div
            key={status}
            onDragOver={(e) => {
              if (!isDeveloper) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverColumn !== status) {
                setDragOverColumn(status);
              }
            }}
            onDragLeave={() => {
              if (dragOverColumn === status) {
                setDragOverColumn(null);
              }
            }}
            onDrop={(e) => {
              if (!isDeveloper) return;
              e.preventDefault();
              setDragOverColumn(null);
              const taskId = e.dataTransfer.getData('text/plain');
              const draggedTask = tasks.find((t) => t._id === taskId);
              if (draggedTask && draggedTask.status !== status) {
                onStatusChange(draggedTask._id, status);
              }
            }}
            className={`flex min-h-[380px] flex-col rounded-xl border border-t-4 bg-slate-100/75 p-3 transition ${meta.headerAccent} ${
              isDragTarget
                ? 'border-blue-400 bg-blue-50/70 ring-2 ring-blue-200'
                : 'border-slate-200'
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                <h2 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  {meta.label}
                </h2>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-2xs tabular-nums">
                {columnTasks.length}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-2.5">
              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300/80 p-6 text-center text-xs text-slate-400">
                  {isDeveloper
                    ? 'Drop a task here'
                    : `No ${status.toLowerCase()} tasks`}
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    isDeveloper={isDeveloper}
                    showDeveloperBadge={showDeveloperBadge}
                    isHighlighted={highlightedIds.has(task._id)}
                    onStatusChange={onStatusChange}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                    onSaveAttachment={onSaveAttachment}
                    onDeleteAttachment={onDeleteAttachment}
                    onPreviewPdf={onPreviewPdf}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
