import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Layers,
  Pencil,
  User
} from 'lucide-react';
import { PROJECT_STATUS_META } from '../constants/taskOptions.js';

export function ProjectSidebar({
  projects,
  selectedProjectId,
  onSelectProject,
  totalTaskCount,
  showDeveloperBadge,
  isDeveloper,
  onEditProject
}) {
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
  }, [projects, updateScrollState]);

  const scrollByAmount = (delta) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ top: delta, behavior: 'smooth' });
  };

  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-20 flex max-h-[calc(100vh-6.5rem)] flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
        <div className="mb-2 flex shrink-0 items-center justify-between px-2 py-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Projects
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {projects.length}
            </span>
          </div>

          {(scrollState.canUp || scrollState.canDown) && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollByAmount(-180)}
                disabled={!scrollState.canUp}
                title="Scroll projects up"
                aria-label="Scroll projects up"
                className="rounded p-0.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(180)}
                disabled={!scrollState.canDown}
                title="Scroll projects down"
                aria-label="Scroll projects down"
                className="rounded p-0.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onSelectProject('all')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition ${
              selectedProjectId === 'all'
                ? 'bg-blue-50 font-medium text-blue-700'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Layers className="h-4 w-4 shrink-0 text-blue-600" />
              <span className="truncate">All Projects</span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                selectedProjectId === 'all'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {totalTaskCount}
            </span>
          </button>

          <div className="my-2 border-t border-slate-100" />
        </div>

        <nav
          ref={listRef}
          onScroll={updateScrollState}
          className="sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto pr-1"
        >
          {projects.length === 0 ? (
            <p className="px-2.5 py-3 text-xs text-slate-400">
              No projects yet.
            </p>
          ) : null}

          {projects.map((project) => {
            const isSelected = selectedProjectId === project._id;
            const statusClass =
              PROJECT_STATUS_META[project.status] || PROJECT_STATUS_META.Active;

            return (
              <div
                key={project._id}
                onClick={() => onSelectProject(project._id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectProject(project._id);
                  }
                }}
                className={`group flex w-full cursor-pointer flex-col gap-1.5 rounded-lg px-2.5 py-2 text-left transition ${
                  isSelected
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <FolderKanban
                      className={`h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-blue-600'
                          : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    <span className="truncate text-sm font-medium">
                      {project.name}
                    </span>
                  </span>

                  <div className="flex shrink-0 items-center gap-1">
                    {isDeveloper && onEditProject && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditProject(project);
                        }}
                        title={`Edit ${project.name}`}
                        aria-label={`Edit ${project.name}`}
                        className="rounded p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-white hover:text-slate-700"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                        isSelected
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {project.code}
                    </span>
                  </div>
                </div>

                {showDeveloperBadge && project.createdByName && (
                  <div className="pl-6">
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                      <User className="h-2.5 w-2.5" />
                      {project.createdByName}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pl-6 text-[11px]">
                  <span
                    className={`rounded border px-1.5 py-0.2 font-medium ${statusClass}`}
                  >
                    {project.status}
                  </span>
                  <div className="flex items-center gap-2 text-slate-500">
                    {project.blockedCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-red-600">
                        <AlertTriangle className="h-3 w-3" />
                        {project.blockedCount}
                      </span>
                    )}
                    <span className="tabular-nums">{project.taskCount} tasks</span>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
