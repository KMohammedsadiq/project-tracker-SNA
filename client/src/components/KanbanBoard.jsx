import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { STATUS_META, TASK_STATUSES } from '../constants/taskOptions.js';
import { TaskCard } from './TaskCard.jsx';

function KanbanColumn({
  status,
  columnTasks,
  allTasks,
  isDeveloper,
  showDeveloperBadge,
  highlightedIds,
  isDragTarget,
  onDragOver,
  onDragLeave,
  onDrop,
  onStatusChange,
  onEditTask,
  onDeleteTask,
  onOpenDetails,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const meta = STATUS_META[status];
  const listRef = useRef(null);
  const [scrollState, setScrollState] = useState({
    canUp: false,
    canDown: false
  });

  const updateScrollState = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const canUp = el.scrollTop > 2;
    const canDown = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setScrollState((prev) =>
      prev.canUp === canUp && prev.canDown === canDown
        ? prev
        : { canUp, canDown }
    );
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [columnTasks, updateScrollState]);

  const scrollByAmount = (delta) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ top: delta, behavior: 'smooth' });
  };

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, allTasks)}
      className={`flex min-h-[380px] max-h-[660px] flex-col rounded-2xl border border-t-[3px] bg-slate-100/80 p-3 transition md:h-[max(380px,calc(100vh-19.5rem))] ${meta.headerAccent} ${
        isDragTarget
          ? 'border-blue-400 bg-blue-50/70 ring-2 ring-blue-200'
          : 'border-slate-200/85'
      }`}
    >
      <div className="mb-3 flex shrink-0 items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
          <h2 className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
            {meta.label}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {(scrollState.canUp || scrollState.canDown) && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => scrollByAmount(-220)}
                disabled={!scrollState.canUp}
                title={`Scroll ${meta.label} up`}
                aria-label={`Scroll ${meta.label} up`}
                className="rounded-md p-0.5 text-slate-500 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(220)}
                disabled={!scrollState.canDown}
                title={`Scroll ${meta.label} down`}
                aria-label={`Scroll ${meta.label} down`}
                className="rounded-md p-0.5 text-slate-500 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200/80 tabular-nums">
            {columnTasks.length}
          </span>
        </div>
      </div>

      <div
        ref={listRef}
        onScroll={updateScrollState}
        className="sidebar-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1"
      >
        {columnTasks.length === 0 ? (
          <div className="flex h-full min-h-[260px] items-center justify-center rounded-xl border border-dashed border-slate-300/80 bg-white/40 p-6 text-center text-xs font-medium text-slate-400">
            {isDeveloper
              ? 'Drop a task card here'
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
              onOpenDetails={onOpenDetails}
              onSaveAttachment={onSaveAttachment}
              onDeleteAttachment={onDeleteAttachment}
              onPreviewPdf={onPreviewPdf}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({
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
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const grouped = TASK_STATUSES.reduce((acc, status) => {
    acc[status] = tasks.filter((task) => task.status === status);
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => (
        <KanbanColumn
          key={status}
          status={status}
          columnTasks={grouped[status] || []}
          allTasks={tasks}
          isDeveloper={isDeveloper}
          showDeveloperBadge={showDeveloperBadge}
          highlightedIds={highlightedIds}
          isDragTarget={dragOverColumn === status}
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
          onDrop={(e, all) => {
            if (!isDeveloper) return;
            e.preventDefault();
            setDragOverColumn(null);
            const taskId = e.dataTransfer.getData('text/plain');
            const draggedTask = all.find((t) => t._id === taskId);
            if (draggedTask && draggedTask.status !== status) {
              onStatusChange(draggedTask._id, status);
            }
          }}
          onStatusChange={onStatusChange}
          onEditTask={onEditTask}
          onDeleteTask={onDeleteTask}
          onOpenDetails={onOpenDetails}
          onSaveAttachment={onSaveAttachment}
          onDeleteAttachment={onDeleteAttachment}
          onPreviewPdf={onPreviewPdf}
        />
      ))}
    </div>
  );
}
