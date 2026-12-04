import { useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Trash2,
  Upload,
  User
} from 'lucide-react';
import { uploadToCloudinary } from '../utils/cloudinaryUpload.js';
import { formatFileSize, formatRelativeTime } from '../utils/formatters.js';

function ProjectAttachmentCard({
  project,
  canManage,
  showDeveloperBadge,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const fileInputRef = useRef(null);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const attachments = project.attachments || [];

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setUploadProgress(0);

    try {
      const metadata = await uploadToCloudinary(file, (percent) => {
        setUploadProgress(percent);
      });
      await onSaveAttachment(project._id, metadata);
    } catch (err) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleDelete = async (attachment) => {
    if (!window.confirm(`Remove "${attachment.fileName}" from ${project.name}?`)) {
      return;
    }
    setDeletingId(attachment._id);
    setUploadError('');
    try {
      await onDeleteAttachment(project._id, attachment._id);
    } catch (err) {
      setUploadError(err.message || 'Failed to delete attachment');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
            {project.code}
          </span>
          <h3 className="text-sm font-semibold text-slate-900">{project.name}</h3>
          {showDeveloperBadge && project.createdByName && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
              <User className="h-3 w-3" />
              {project.createdByName}
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 tabular-nums">
            {attachments.length} {attachments.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {canManage && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadProgress !== null}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5 text-blue-600" />
              {uploadProgress !== null
                ? `Uploading ${uploadProgress}%`
                : 'Attach PDF / Excel / CSV'}
            </button>
          </div>
        )}
      </div>

      {uploadProgress !== null && (
        <div className="mt-3 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Uploading to Cloudinary...</span>
            <span className="font-medium tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {uploadError && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {uploadError}
        </div>
      )}

      {attachments.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">
          {canManage
            ? 'No attachments uploaded yet. Supported: .pdf, .xlsx, .xls, .csv (max 10 MB).'
            : 'No files attached to this project.'}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {attachments.map((att) => {
            const isPdf = String(att.fileType || '').toLowerCase() === 'pdf';
            return (
              <li
                key={att._id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      isPdf
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    {isPdf ? (
                      <FileText className="h-4 w-4" />
                    ) : (
                      <FileSpreadsheet className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800">
                      {att.fileName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <span className="uppercase">{att.fileType}</span> ·{' '}
                      {formatFileSize(att.fileSize)} · Uploaded{' '}
                      {formatRelativeTime(att.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {isPdf && (
                    <button
                      type="button"
                      onClick={() => onPreviewPdf(att)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5 text-blue-600" />
                      Preview
                    </button>
                  )}

                  <a
                    href={att.fileUrl}
                    download={att.fileName}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5 text-slate-500" />
                    Download
                  </a>

                  {canManage && (
                    <button
                      type="button"
                      disabled={deletingId === att._id}
                      onClick={() => handleDelete(att)}
                      aria-label={`Delete ${att.fileName}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function ProjectAttachmentsPanel({
  projects,
  selectedProjectId,
  canManage,
  showDeveloperBadge,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf
}) {
  const visibleProjects =
    selectedProjectId && selectedProjectId !== 'all'
      ? projects.filter((p) => p._id === selectedProjectId)
      : projects;

  if (projects.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-800">
            Project Attachments
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          {canManage
            ? 'Direct Cloudinary uploads (.pdf, .xlsx, .xls, .csv · max 10 MB)'
            : 'Preview PDFs or download Excel/CSV reports'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {visibleProjects.map((project) => (
          <ProjectAttachmentCard
            key={project._id}
            project={project}
            canManage={canManage}
            showDeveloperBadge={showDeveloperBadge}
            onSaveAttachment={onSaveAttachment}
            onDeleteAttachment={onDeleteAttachment}
            onPreviewPdf={onPreviewPdf}
          />
        ))}
      </div>
    </section>
  );
}
