import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Layers,
  Pencil,
  Search,
  X
} from 'lucide-react';
import { PROJECT_STATUS_META } from '../constants/taskOptions.js';
import { getInitials } from '../utils/formatters.js';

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
  const [projectSearch, setProjectSearch] = useState('');
  const [scrollState, setScrollState] = useState({
    canUp: false,
    canDown: false
  });

  const filteredProjects = useMemo(() => {
    const term = projectSearch.trim().toLowerCase();
    if (!term) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.createdByName || '').toLowerCase().includes(term)
    );
  }, [projects, projectSearch]);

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
  }, [filteredProjects, updateScrollState]);

  const scrollByAmount = (delta) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollBy({ top: delta, behavior: 'smooth' });
  };

  return (
    <aside className="hidden w-68 shrink-0 lg:block">
      <div className="sticky top-[72px] flex max-h-[calc(100vh-5.75rem)] flex-col rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm shadow-slate-200/50">
        <div className="mb-2.5 flex shrink-0 items-center justify-between px-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Projects
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
              {projects.length}
            </span>
          </div>

          {(scrollState.canUp || scrollState.canDown) && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => scrollByAmount(-180)}
                disabled={!scrollState.canUp}
                title="Scroll projects up"
                aria-label="Scroll projects up"
                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(180)}
                disabled={!scrollState.canDown}
                title="Scroll projects down"
                aria-label="Scroll projects down"
                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="shrink-0 space-y-2">
          <button
            type="button"
            onClick={() => onSelectProject('all')}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition ${
              selectedProjectId === 'all'
                ? 'bg-blue-50/90 font-semibold text-blue-700 ring-1 ring-blue-200/80'
                : 'font-medium text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Layers className="h-4 w-4 shrink-0 text-blue-600" />
              <span className="truncate">All Projects</span>
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                selectedProjectId === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {totalTaskCount}
            </span>
          </button>

          {projects.length > 3 && (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Filter projects..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/80 py-1.5 pr-7 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              {projectSearch && (
                <button
                  type="button"
                  onClick={() => setProjectSearch('')}
                  aria-label="Clear project search"
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <div className="border-t border-slate-100" />
        </div>

        <nav
          ref={listRef}
          onScroll={updateScrollState}
          className="sidebar-scroll mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1"
        >
          {filteredProjects.length === 0 ? (
            <p className="px-2.5 py-4 text-center text-xs text-slate-400">
              {projects.length === 0 ? 'No projects yet.' : 'No matching projects.'}
            </p>
          ) : null}

          {filteredProjects.map((project) => {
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
                className={`group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl px-2.5 py-2.5 text-left transition ${
                  isSelected
                    ? 'bg-blue-50/90 text-blue-800 ring-1 ring-blue-200/80'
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
                    <span className="truncate text-[13px] font-semibold">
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
                        className="rounded-md p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-white hover:text-slate-700"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {project.code}
                    </span>
                  </div>
                </div>

                {showDeveloperBadge && project.createdByName && (
                  <div className="flex items-center gap-1.5 pl-6">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-indigo-100 text-[9px] font-bold text-indigo-700">
                      {getInitials(project.createdByName)}
                    </span>
                    <span className="truncate text-[11px] font-medium text-slate-500">
                      {project.createdByName}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pl-6 text-[11px]">
                  <span
                    className={`rounded-md border px-1.5 py-0.2 text-[10px] font-semibold ${statusClass}`}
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
                    <span className="text-[11px] font-medium tabular-nums">
                      {project.taskCount} {project.taskCount === 1 ? 'task' : 'tasks'}
                    </span>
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
