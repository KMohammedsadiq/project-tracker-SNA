import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PROJECT_STATUSES } from '../constants/taskOptions.js';

export function ProjectModal({
  isOpen,
  onClose,
  onSubmit,
  initialProject,
  isSubmitting,
  error
}) {
  const isEditing = Boolean(initialProject);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('Active');

  useEffect(() => {
    if (!isOpen) return;
    if (initialProject) {
      setName(initialProject.name || '');
      setCode(initialProject.code || '');
      setStatus(initialProject.status || 'Active');
    } else {
      setName('');
      setCode('');
      setStatus('Active');
    }
  }, [isOpen, initialProject]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || (!isEditing && !code.trim())) return;

    const payload = {
      name: name.trim(),
      status
    };
    if (!isEditing) {
      payload.code = code.trim().toUpperCase();
    }
    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            {isEditing ? `Edit Project ${initialProject.code}` : 'Create New Project'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="project-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Project Name
            </label>
            <input
              id="project-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Customer Portal Redesign"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="project-code"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Project Code
              </label>
              <input
                id="project-code"
                type="text"
                required
                disabled={isEditing}
                maxLength={10}
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="e.g., CPR"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Used for keys like {code || 'CPR'}-1
              </p>
            </div>

            <div>
              <label
                htmlFor="project-status"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="project-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {PROJECT_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting || !name.trim() || (!isEditing && !code.trim())
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
