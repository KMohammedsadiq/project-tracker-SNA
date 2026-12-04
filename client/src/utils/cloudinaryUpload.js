const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['pdf', 'xlsx', 'xls', 'csv', 'ppt', 'pptx']);
const RAW_EXTENSIONS = new Set(['xlsx', 'xls', 'csv', 'ppt', 'pptx']);

export function getFileExtension(fileName) {
  const parts = String(fileName || '').toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

export function validateAttachmentFile(file) {
  if (!file) {
    throw new Error('No file selected');
  }
  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error('Only .pdf, .xlsx, .xls, .csv, .ppt, and .pptx files are supported');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 10 MB maximum size limit');
  }
  return ext;
}

export function uploadToCloudinary(file, onProgress) {
  const ext = validateAttachmentFile(file);
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

  if (!cloudName || !uploadPreset) {
    return Promise.reject(
      new Error(
        'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in client/.env.'
      )
    );
  }

  const resourceType = RAW_EXTENSIONS.has(ext) ? 'raw' : 'auto';
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve({
            fileName: file.name,
            fileUrl: data.secure_url,
            publicId: data.public_id,
            fileType: ext,
            fileSize: file.size
          });
        } else {
          reject(
            new Error(data?.error?.message || `Cloudinary upload failed (${xhr.status})`)
          );
        }
      } catch {
        reject(new Error('Invalid response from Cloudinary'));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading to Cloudinary'));
    };

    xhr.send(formData);
  });
}
