import {
  FolderPlus,
  Layers,
  LogOut,
  MonitorCheck,
  Plus,
  RefreshCw,
  Shield,
  Users
} from 'lucide-react';
import { formatSyncTimestamp } from '../utils/formatters.js';

const ROLE_BADGE_MAP = {
  admin: 'border-purple-200 bg-purple-50 text-purple-700',
  manager: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  developer: 'border-blue-200 bg-blue-50 text-blue-700'
};

export function TopBar({
  user,
  adminTab,
  onAdminTabChange,
  lastSyncedAt,
  isFetching,
  onOpenNewProject,
  onOpenNewTask,
  onLogout
}) {
  const isDeveloper = user?.role === 'developer';
  const isAdmin = user?.role === 'admin';
  const roleBadgeClass = ROLE_BADGE_MAP[user?.role] || ROLE_BADGE_MAP.developer;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-900">
                SprintPulse
              </h1>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${roleBadgeClass}`}
              >
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {isDeveloper
                ? `Developer workspace · ${user?.name}`
                : isAdmin
                  ? `Administrator console · ${user?.name}`
                  : `Manager live monitoring · ${user?.name}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="font-semibold text-emerald-700">Live</span>
            <span className="text-slate-300">|</span>
            <span className="tabular-nums text-slate-600">
              Last synced {formatSyncTimestamp(lastSyncedAt)}
            </span>
            {isFetching && (
              <RefreshCw className="h-3 w-3 animate-spin text-emerald-600" />
            )}
          </div>

          {isAdmin && (
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
              role="group"
              aria-label="Admin Section"
            >
              <button
                type="button"
                onClick={() => onAdminTabChange('monitoring')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  adminTab === 'monitoring'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MonitorCheck className="h-3.5 w-3.5" />
                Live Monitoring
              </button>
              <button
                type="button"
                onClick={() => onAdminTabChange('users')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  adminTab === 'users'
                    ? 'bg-white text-purple-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                User Management
              </button>
            </div>
          )}

          {isDeveloper && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenNewProject}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
              >
                <FolderPlus className="h-3.5 w-3.5 text-slate-500" />
                New Project
              </button>
              <button
                type="button"
                onClick={onOpenNewTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New Task
              </button>
            </div>
          )}

          {isAdmin && (
            <span className="hidden items-center gap-1 rounded-lg border border-purple-200 bg-purple-50/70 px-2.5 py-1.5 text-xs font-medium text-purple-700 xl:inline-flex">
              <Shield className="h-3.5 w-3.5" />
              Admin Access
            </span>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" />
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
