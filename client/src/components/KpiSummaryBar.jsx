import { AlertOctagon, CheckCircle2, Clock, ListChecks } from 'lucide-react';

export function KpiSummaryBar({ summary, isLoading }) {
  const totalTasks = summary?.totalTasks ?? 0;
  const todoCount = summary?.todoCount ?? 0;
  const inProgressCount = summary?.inProgressCount ?? 0;
  const blockedCount = summary?.blockedCount ?? 0;
  const doneCount = summary?.doneCount ?? 0;
  const completionPercentage = summary?.completionPercentage ?? 0;

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Total Tasks
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <ListChecks className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {isLoading ? '--' : totalTasks}
          </span>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            To Do: {isLoading ? '--' : todoCount}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-blue-200 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            In Progress
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold tracking-tight text-blue-700 tabular-nums">
            {isLoading ? '--' : inProgressCount}
          </span>
          <span className="text-[11px] font-medium text-blue-600/80">
            Active execution
          </span>
        </div>
      </div>

      <div
        className={`rounded-2xl border p-4 shadow-xs transition hover:shadow-sm ${
          blockedCount > 0
            ? 'border-red-200 bg-gradient-to-br from-red-50/90 to-white hover:border-red-300'
            : 'border-slate-200/90 bg-white hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between">
          <span
            className={`text-[11px] font-bold tracking-wider uppercase ${
              blockedCount > 0 ? 'text-red-700' : 'text-slate-500'
            }`}
          >
            Blocked
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              blockedCount > 0
                ? 'bg-red-100 text-red-600 ring-1 ring-red-200'
                : 'bg-rose-50 text-rose-500'
            }`}
          >
            <AlertOctagon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span
            className={`text-2xl font-bold tracking-tight tabular-nums ${
              blockedCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {isLoading ? '--' : blockedCount}
          </span>
          <span
            className={`text-[11px] font-semibold ${
              blockedCount > 0 ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {blockedCount > 0 ? 'Requires attention' : 'All clear'}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-emerald-200 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            Completion
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {isLoading ? '--' : `${completionPercentage}%`}
          </span>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            {doneCount} of {totalTasks} done
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>
    </section>
  );
}
