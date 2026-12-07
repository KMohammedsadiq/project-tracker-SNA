import {
  FolderPlus,
  Layers,
  LogOut,
  MonitorCheck,
  Plus,
  RefreshCw,
  Users
} from 'lucide-react';
import { formatSyncTimestamp, getInitials } from '../utils/formatters.js';

const ROLE_BADGE_MAP = {
  admin: 'border-purple-200/80 bg-purple-50 text-purple-700',
  manager: 'border-indigo-200/80 bg-indigo-50 text-indigo-700',
  developer: 'border-blue-200/80 bg-blue-50 text-blue-700'
};

const AVATAR_COLOR_MAP = {
  admin: 'bg-purple-600 text-white',
  manager: 'bg-indigo-600 text-white',
  developer: 'bg-blue-600 text-white'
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
  const avatarColor = AVATAR_COLOR_MAP[user?.role] || AVATAR_COLOR_MAP.developer;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 shadow-2xs backdrop-blur-md">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20">
            <Layers className="h-4.5 w-4.5" />
          </div>

          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[15px] font-bold tracking-tight text-slate-900">
                  SprintPulse
                </h1>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${roleBadgeClass}`}
                >
                  {user?.role}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">
                {isDeveloper
                  ? 'Developer Workspace'
                  : isAdmin
                    ? 'Administrator Console'
                    : 'Executive Live Monitoring'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="font-semibold text-emerald-700">Live</span>
            <span className="text-emerald-200">|</span>
            <span className="tabular-nums text-[11px] font-medium text-slate-600">
              Synced {formatSyncTimestamp(lastSyncedAt)}
            </span>
            {isFetching && (
              <RefreshCw className="h-3 w-3 animate-spin text-emerald-600" />
            )}
          </div>

          {isAdmin && (
            <div
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100/90 p-0.5"
              role="group"
              aria-label="Admin Section"
            >
              <button
                type="button"
                onClick={() => onAdminTabChange('monitoring')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  adminTab === 'monitoring'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MonitorCheck className="h-3.5 w-3.5 text-blue-600" />
                Monitoring
              </button>
              <button
                type="button"
                onClick={() => onAdminTabChange('users')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  adminTab === 'users'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-3.5 w-3.5 text-purple-600" />
                User Management
              </button>
            </div>
          )}

          {isDeveloper && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenNewProject}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-400 hover:bg-slate-50"
              >
                <FolderPlus className="h-3.5 w-3.5 text-slate-500" />
                New Project
              </button>
              <button
                type="button"
                onClick={onOpenNewTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                New Task
              </button>
            </div>
          )}

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2 sm:flex">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold shadow-2xs ${avatarColor}`}
              >
                {getInitials(user?.name)}
              </div>
              <span className="max-w-[130px] truncate text-xs font-semibold text-slate-700">
                {user?.name}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
