export const TASK_STATUSES = ['To Do', 'In Progress', 'Blocked', 'Done'];

export const TASK_PRIORITIES = ['High', 'Medium', 'Low'];

export const PROJECT_STATUSES = ['Active', 'On Hold', 'Completed'];

export const STATUS_META = {
  'To Do': {
    label: 'To Do',
    dotClass: 'bg-slate-400',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    headerAccent: 'border-t-slate-400'
  },
  'In Progress': {
    label: 'In Progress',
    dotClass: 'bg-blue-500',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    headerAccent: 'border-t-blue-500'
  },
  Blocked: {
    label: 'Blocked',
    dotClass: 'bg-red-500',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    headerAccent: 'border-t-red-500'
  },
  Done: {
    label: 'Done',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    headerAccent: 'border-t-emerald-500'
  }
};

export const PRIORITY_META = {
  High: {
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500'
  },
  Medium: {
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500'
  },
  Low: {
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    dotClass: 'bg-slate-400'
  }
};

export const PROJECT_STATUS_META = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Hold': 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-slate-100 text-slate-600 border-slate-200'
};
