import { Shield, UserCheck, UserX } from 'lucide-react';
import { getInitials } from '../utils/formatters.js';

export function AdminUsersPanel({
  users,
  currentUserId,
  isLoading,
  onChangeRole,
  onToggleStatus,
  updatingUserId,
  error
}) {
  if (isLoading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/60" />
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            User Management
          </h2>
          <p className="text-xs text-slate-500">
            Assign Manager or Developer roles and manage account access.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-2xs tabular-nums">
          {users.length} registered {users.length === 1 ? 'user' : 'users'}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/90 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3.5">User</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {users.map((account) => {
                const isSelf = account._id === currentUserId;
                const isAdmin = account.role === 'admin';
                const isBusy = updatingUserId === account._id;

                return (
                  <tr key={account._id} className="transition hover:bg-slate-50/80">
                    <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                            isAdmin
                              ? 'bg-purple-100 text-purple-700'
                              : account.role === 'manager'
                                ? 'bg-indigo-100 text-indigo-700'
                                : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          {getInitials(account.name)}
                        </span>
                        <span>{account.name}</span>
                        {isSelf && (
                          <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-200/70">
                            You
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {account.email}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                          <Shield className="h-3.5 w-3.5" />
                          Admin
                        </span>
                      ) : (
                        <select
                          aria-label={`Role for ${account.email}`}
                          disabled={isBusy}
                          value={account.role}
                          onChange={(e) => onChangeRole(account._id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                        >
                          <option value="developer">Developer</option>
                          <option value="manager">Manager</option>
                        </select>
                      )}
                    </td>

                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          account.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            account.isActive ? 'bg-emerald-500' : 'bg-red-500'
                          }`}
                        />
                        {account.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {account.createdAt
                        ? new Date(account.createdAt).toLocaleDateString()
                        : '--'}
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {isAdmin || isSelf ? (
                        <span className="text-xs text-slate-400">Protected</span>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onToggleStatus(account._id, !account.isActive)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            account.isActive
                              ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {account.isActive ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Disable
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Enable
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
