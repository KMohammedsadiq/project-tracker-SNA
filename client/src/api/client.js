const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'sprintpulse_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      message = response.statusText || message;
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export function loginUser(payload) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function signupDeveloper(payload) {
  return request('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function fetchCurrentUser() {
  return request('/api/auth/me');
}

export function fetchProjects({ developerId } = {}) {
  const params = new URLSearchParams();
  if (developerId && developerId !== 'all') params.set('developerId', developerId);
  const qs = params.toString();
  return request(`/api/projects${qs ? `?${qs}` : ''}`);
}

export function createProject(payload) {
  return request('/api/projects', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateProject(id, payload) {
  return request(`/api/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function addProjectAttachment(projectId, payload) {
  return request(`/api/projects/${projectId}/attachments`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function deleteProjectAttachment(projectId, attachmentId) {
  return request(`/api/projects/${projectId}/attachments/${attachmentId}`, {
    method: 'DELETE'
  });
}

export function fetchTasks({ developerId, projectId, status, priority, search } = {}) {
  const params = new URLSearchParams();
  if (developerId && developerId !== 'all') params.set('developerId', developerId);
  if (projectId && projectId !== 'all') params.set('projectId', projectId);
  if (status && status !== 'All') params.set('status', status);
  if (priority && priority !== 'All') params.set('priority', priority);
  if (search && search.trim()) params.set('search', search.trim());
  const qs = params.toString();
  return request(`/api/tasks${qs ? `?${qs}` : ''}`);
}

export function createTask(payload) {
  return request('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateTask(id, payload) {
  return request(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function deleteTask(id) {
  return request(`/api/tasks/${id}`, {
    method: 'DELETE'
  });
}

export function addTaskAttachment(taskId, payload) {
  return request(`/api/tasks/${taskId}/attachments`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function deleteTaskAttachment(taskId, attachmentId) {
  return request(`/api/tasks/${taskId}/attachments/${attachmentId}`, {
    method: 'DELETE'
  });
}

export function fetchDashboardSummary({ developerId, projectId } = {}) {
  const params = new URLSearchParams();
  if (developerId && developerId !== 'all') params.set('developerId', developerId);
  if (projectId && projectId !== 'all') params.set('projectId', projectId);
  const qs = params.toString();
  return request(`/api/dashboard/summary${qs ? `?${qs}` : ''}`);
}

export function fetchDevelopers() {
  return request('/api/dashboard/developers');
}

export function fetchAdminUsers() {
  return request('/api/admin/users');
}

export function updateUserRole(userId, role) {
  return request(`/api/admin/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role })
  });
}

export function updateUserStatus(userId, isActive) {
  return request(`/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive })
  });
}
