import {
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  Download,
  LayoutGrid,
  Search,
  Table2,
  X
} from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../constants/taskOptions.js';

export function FilterToolbar({
  projects,
  selectedProjectId,
  onSelectProject,
  showDeveloperFilter,
  developers,
  selectedDeveloperId,
  onSelectDeveloper,
  search,
  onSearchChange,
  priorityFilter,
  onPriorityFilterChange,
  statusFilter,
  onStatusFilterChange,
  overdueOnly,
  onOverdueOnlyChange,
  sortBy,
  onSortByChange,
  displayMode,
  onDisplayModeChange,
  canManage,
  onExportCsv,
  taskCount
}) {
  const hasActiveFilters =
    Boolean(search.trim()) ||
    priorityFilter !== 'All' ||
    statusFilter !== 'All' ||
    overdueOnly ||
    (showDeveloperFilter && selectedDeveloperId !== 'all');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {showDeveloperFilter && (
          <select
            aria-label="Filter by developer"
            value={selectedDeveloperId}
            onChange={(e) => onSelectDeveloper(e.target.value)}
            className="rounded-xl border border-indigo-200/90 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="all">All Developers</option>
            {developers.map((dev) => (
              <option key={dev._id} value={dev._id}>
                {dev.name}
              </option>
            ))}
          </select>
        )}

        <div className="w-full sm:w-48 lg:hidden">
          <select
            aria-label="Project Switcher"
            value={selectedProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
          >
            <option value="all">All Projects</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.code} — {project.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search key, title, notes, blocker..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-1.5 pr-8 pl-8.5 text-xs text-slate-800 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/10 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => onPriorityFilterChange(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition focus:border-blue-500 focus:bg-white focus:outline-none"
        >
          <option value="All">All Priorities</option>
          {TASK_PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {priority} Priority
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition focus:border-blue-500 focus:bg-white focus:outline-none"
        >
          <option value="All">All Statuses</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => onOverdueOnlyChange(!overdueOnly)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
            overdueOnly
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-slate-200 bg-slate-50/80 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Overdue
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onPriorityFilterChange('All');
              onStatusFilterChange('All');
              onOverdueOnlyChange(false);
              if (showDeveloperFilter) {
                onSelectDeveloper('all');
              }
            }}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs text-slate-600">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="priority">Sort: Highest Priority</option>
            <option value="dueDate">Sort: Due Date</option>
            <option value="key">Sort: Task Key</option>
          </select>
        </div>

        {(displayMode === 'table' || !canManage) && (
          <button
            type="button"
            onClick={onExportCsv}
            disabled={taskCount === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            Export CSV
          </button>
        )}

        <div
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100/90 p-0.5"
          role="group"
          aria-label="Layout View"
        >
          <button
            type="button"
            onClick={() => onDisplayModeChange('board')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              displayMode === 'board'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Board
          </button>
          <button
            type="button"
            onClick={() => onDisplayModeChange('table')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              displayMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => onDisplayModeChange('analytics')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              displayMode === 'analytics'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Analytics
          </button>
        </div>
      </div>
    </div>
  );
}
