import { AlertOctagon, CheckCircle2, Clock, ListChecks } from 'lucide-react';

export function KpiSummaryBar({ summary, isLoading }) {
  const totalTasks = summary?.totalTasks ?? 0;
  const inProgressCount = summary?.inProgressCount ?? 0;
  const blockedCount = summary?.blockedCount ?? 0;
  const doneCount = summary?.doneCount ?? 0;
  const completionPercentage = summary?.completionPercentage ?? 0;

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Total Tasks
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <ListChecks className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {isLoading ? '--' : totalTasks}
          </span>
          <span className="text-xs text-slate-500">across scope</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            In Progress
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Clock className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-blue-700 tabular-nums">
            {isLoading ? '--' : inProgressCount}
          </span>
          <span className="text-xs text-slate-500">active work</span>
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 shadow-xs transition ${
          blockedCount > 0
            ? 'border-red-300 bg-red-50/70'
            : 'border-red-200 bg-red-50/30'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-red-700 uppercase">
            Blocked
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100 text-red-600">
            <AlertOctagon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-red-700 tabular-nums">
            {isLoading ? '--' : blockedCount}
          </span>
          <span className="text-xs font-medium text-red-600">
            {blockedCount > 0 ? 'needs attention' : 'no blockers'}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Completion
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline justify-between">
          <span className="text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {isLoading ? '--' : `${completionPercentage}%`}
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {doneCount} / {totalTasks} done
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>
      </div>
    </section>
  );
}
