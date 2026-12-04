import { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Link2,
  Paperclip,
  Plus,
  Presentation,
  StickyNote,
  Trash2,
  X
} from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../constants/taskOptions.js';
import { uploadToCloudinary } from '../utils/cloudinaryUpload.js';
import { formatFileSize } from '../utils/formatters.js';
import { TaskAttachments } from './TaskAttachments.jsx';

export function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  projects,
  initialTask,
  defaultProjectName,
  isSubmitting,
  error,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const isEditing = Boolean(initialTask);
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState('');
  const [projectName, setProjectName] = useState('');
  const [status, setStatus] = useState('To Do');
  const [priority, setPriority] = useState('Medium');
  const [blockerNote, setBlockerNote] = useState('');
  const [notes, setNotes] = useState('');
  const [links, setLinks] = useState([]);
  const [draftLinkLabel, setDraftLinkLabel] = useState('');
  const [draftLinkUrl, setDraftLinkUrl] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setUploadProgress(null);
    setUploadError('');
    setDraftLinkLabel('');
    setDraftLinkUrl('');
    if (initialTask) {
      setTitle(initialTask.title || '');
      setProjectName(initialTask.projectName || '');
      setStatus(initialTask.status || 'To Do');
      setPriority(initialTask.priority || 'Medium');
      setBlockerNote(initialTask.blockerNote || '');
      setNotes(initialTask.notes || '');
      setLinks(
        Array.isArray(initialTask.links)
          ? initialTask.links.map((item) => ({
              label: item.label || '',
              url: item.url || ''
            }))
          : []
      );
      setDueDate(initialTask.dueDate || '');
      setPendingAttachments([]);
    } else {
      setTitle('');
      setProjectName(defaultProjectName || '');
      setStatus('To Do');
      setPriority('Medium');
      setBlockerNote('');
      setNotes('');
      setLinks([]);
      setDueDate('');
      setPendingAttachments([]);
    }
  }, [isOpen, initialTask, defaultProjectName]);

  if (!isOpen) return null;

  const normalizeLinkUrl = (raw) => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const handleAddLink = () => {
    const normalizedUrl = normalizeLinkUrl(draftLinkUrl);
    if (!normalizedUrl) return;
    setLinks((prev) => [
      ...prev,
      { label: draftLinkLabel.trim(), url: normalizedUrl }
    ]);
    setDraftLinkLabel('');
    setDraftLinkUrl('');
  };

  const handlePendingFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setUploadProgress(0);
    try {
      const metadata = await uploadToCloudinary(file, (percent) => {
        setUploadProgress(percent);
      });
      setPendingAttachments((prev) => [...prev, metadata]);
    } catch (err) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !projectName.trim()) return;

    const finalLinks = [...links];
    const pendingUrl = normalizeLinkUrl(draftLinkUrl);
    if (pendingUrl) {
      finalLinks.push({ label: draftLinkLabel.trim(), url: pendingUrl });
    }

    const payload = {
      title: title.trim(),
      projectName: projectName.trim(),
      status,
      priority,
      blockerNote: blockerNote.trim(),
      notes: notes.trim(),
      links: finalLinks,
      dueDate
    };
    if (!isEditing && pendingAttachments.length > 0) {
      payload.attachments = pendingAttachments;
    }
    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {isEditing ? `Edit Task ${initialTask.key}` : 'Create New Task'}
            </h2>
          </div>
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
              htmlFor="task-title"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Implement OAuth callback validation"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-project"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Project Name
              </label>
              <input
                id="task-project"
                type="text"
                required
                list="existing-projects-list"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Type any project name..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <datalist id="existing-projects-list">
                {projects.map((project) => (
                  <option key={project._id} value={project.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="task-due-date"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Due Date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-status"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {TASK_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {TASK_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 transition ${
              status === 'Blocked'
                ? 'border-red-300 bg-red-50/70'
                : 'border-slate-200 bg-slate-50/60'
            }`}
          >
            <label
              htmlFor="task-blocker-note"
              className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold ${
                status === 'Blocked' ? 'text-red-700' : 'text-slate-700'
              }`}
            >
              {status === 'Blocked' && <AlertOctagon className="h-3.5 w-3.5" />}
              Blocker Note {status === 'Blocked' ? '(Visible to Manager)' : '(Optional)'}
            </label>
            <textarea
              id="task-blocker-note"
              rows={2}
              value={blockerNote}
              onChange={(e) => setBlockerNote(e.target.value)}
              placeholder="Describe what is blocking progress or external dependency..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <label
              htmlFor="task-notes"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <StickyNote className="h-3.5 w-3.5 text-slate-500" />
              Notes (Optional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add extra implementation notes, context, or reminders..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Link2 className="h-3.5 w-3.5 text-slate-500" />
                Links (Optional)
              </span>
              <span className="text-[11px] text-slate-400">Docs, PRs, Figma, etc.</span>
            </div>

            {links.length > 0 && (
              <div className="space-y-1.5">
                {links.map((item, idx) => (
                  <div
                    key={`${item.url}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 items-center gap-1.5 font-medium text-blue-600 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {item.label ? `${item.label} (${item.url})` : item.url}
                      </span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setLinks((prev) => prev.filter((_, linkIdx) => linkIdx !== idx))
                      }
                      aria-label={`Remove link ${item.label || item.url}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
              <input
                type="text"
                value={draftLinkLabel}
                onChange={(e) => setDraftLinkLabel(e.target.value)}
                placeholder="Label (optional)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={draftLinkUrl}
                onChange={(e) => setDraftLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
                placeholder="https://example.com/..."
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddLink}
                disabled={!draftLinkUrl.trim()}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Paperclip className="h-3.5 w-3.5 text-slate-500" />
                Task Documents (PDF / Excel / CSV / PPT)
              </span>
              <span className="text-[11px] text-slate-400">Max 10 MB</span>
            </div>

            {isEditing ? (
              <TaskAttachments
                taskId={initialTask._id}
                attachments={initialTask.attachments}
                isDeveloper
                onSaveAttachment={onSaveAttachment}
                onDeleteAttachment={onDeleteAttachment}
                onPreviewPdf={onPreviewPdf}
                compact
              />
            ) : (
              <div className="space-y-2">
                {pendingAttachments.length > 0 && (
                  <div className="space-y-1">
                    {pendingAttachments.map((att, idx) => {
                      const ext = String(att.fileType || '').toLowerCase();
                      const isPdf = ext === 'pdf';
                      const isPpt = ext === 'ppt' || ext === 'pptx';
                      return (
                        <div
                          key={`${att.publicId}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            {isPdf ? (
                              <FileText className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                            ) : isPpt ? (
                              <Presentation className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                            ) : (
                              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                            <span className="truncate font-medium text-slate-700">
                              {att.fileName}
                            </span>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatFileSize(att.fileSize)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAttachments((prev) =>
                                prev.filter((_, itemIdx) => itemIdx !== idx)
                              )
                            }
                            aria-label={`Remove ${att.fileName}`}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {uploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-blue-700">
                      <span>Uploading to Cloudinary...</span>
                      <span className="tabular-nums">{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {uploadError && (
                  <p className="text-xs font-medium text-red-600">{uploadError}</p>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.xlsx,.xls,.csv,.ppt,.pptx"
                  onChange={handlePendingFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadProgress !== null}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 disabled:opacity-50"
                >
                  <Paperclip className="h-3.5 w-3.5" />
                  {uploadProgress !== null
                    ? `Uploading ${uploadProgress}%`
                    : 'Attach PDF / Excel / PPT'}
                </button>
              </div>
            )}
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
                isSubmitting ||
                uploadProgress !== null ||
                !title.trim() ||
                !projectName.trim()
              }
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
