function escapeCsvValue(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTasksToCsv(tasks, projectLabel = 'all-projects') {
  const headers = [
    'Key',
    'Title',
    'Project',
    'Project Code',
    'Developer',
    'Status',
    'Priority',
    'Blocker Note',
    'Notes',
    'Links',
    'Due Date',
    'Last Updated'
  ];

  const rows = tasks.map((task) => [
    task.key,
    task.title,
    task.projectName,
    task.projectCode,
    task.createdByName || '',
    task.status,
    task.priority,
    task.blockerNote || '',
    task.notes || '',
    Array.isArray(task.links)
      ? task.links
          .map((l) => (l.label ? `${l.label}: ${l.url}` : l.url))
          .join(' | ')
      : '',
    task.dueDate || '',
    task.updatedAt ? new Date(task.updatedAt).toISOString() : ''
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvValue).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const safeSlug = projectLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const link = document.createElement('a');
  link.href = url;
  link.download = `status-report-${safeSlug || 'tasks'}-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
