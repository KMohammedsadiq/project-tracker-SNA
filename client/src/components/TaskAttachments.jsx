import { useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Presentation,
  Trash2
} from 'lucide-react';
import { uploadToCloudinary } from '../utils/cloudinaryUpload.js';
import { formatFileSize } from '../utils/formatters.js';

export function TaskAttachments({
  taskId,
  attachments = [],
  isDeveloper,
  onSaveAttachment,
  onDeleteAttachment,
  onPreviewPdf,
  compact = false
}) {
  const fileInputRef = useRef(null);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');

  if (attachments.length === 0 && !isDeveloper) {
    return compact ? <span className="text-xs text-slate-400">—</span> : null;
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    setUploadProgress(0);

    try {
      const metadata = await uploadToCloudinary(file, (percent) => {
        setUploadProgress(percent);
      });
      await onSaveAttachment(taskId, metadata);
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleDelete = async (att) => {
    setDeletingId(att._id);
    setError('');
    try {
      await onDeleteAttachment(taskId, att._id);
    } catch (err) {
      setError(err.message || 'Delete failed');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div className={compact ? 'space-y-1.5' : 'mt-2.5 space-y-1.5'}>
      {attachments.length > 0 && (
        <div className="space-y-1">
          {attachments.map((att) => {
            const ext = String(att.fileType || '').toLowerCase();
            const isPdf = ext === 'pdf';
            const isPpt = ext === 'ppt' || ext === 'pptx';
            return (
              <div
                key={att._id}
                className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/80 px-2 py-1 text-[11px]"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {isPdf ? (
                    <FileText className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : isPpt ? (
                    <Presentation className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  )}
                  <span className="truncate font-medium text-slate-700" title={att.fileName}>
                    {att.fileName}
                  </span>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {formatFileSize(att.fileSize)}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {isPdf && (
                    <button
                      type="button"
                      onClick={() => onPreviewPdf(att)}
                      title="Preview PDF"
                      aria-label={`Preview ${att.fileName}`}
                      className="rounded p-1 text-blue-600 hover:bg-blue-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <a
                    href={att.fileUrl}
                    download={att.fileName}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Download file"
                    aria-label={`Download ${att.fileName}`}
                    className="rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </a>
                  {isDeveloper && (
                    <button
                      type="button"
                      disabled={deletingId === att._id}
                      onClick={() => handleDelete(att)}
                      title="Remove attachment"
                      aria-label={`Remove ${att.fileName}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {uploadProgress !== null && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-blue-700">
            <span>Uploading...</span>
            <span className="tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="text-[11px] font-medium text-red-600">{error}</p>
      )}

      {isDeveloper && (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.xlsx,.xls,.csv,.ppt,.pptx"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadProgress !== null}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded border border-dashed border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-blue-400 hover:text-blue-700 disabled:opacity-50"
          >
            <Paperclip className="h-3 w-3" />
            {uploadProgress !== null ? `Uploading ${uploadProgress}%` : 'Attach PDF / Excel / PPT'}
          </button>
        </div>
      )}
    </div>
  );
}
