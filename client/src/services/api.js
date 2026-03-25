const BASE = '/api';

async function request(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error?.message || 'API error'), { code: data.error?.code, status: res.status });
  return data;
}

export const api = {
  getTasks:    (status) => request('GET', status ? `/tasks?status=${status}` : '/tasks'),
  getTask:     (id) => request('GET', `/tasks/${id}`),
  createTask:  (data) => request('POST', '/tasks', data),
  updateTask:  (id, data) => request('PUT', `/tasks/${id}`, data),
  patchStatus: (id, status) => request('PATCH', `/tasks/${id}/status`, { status }),
  deleteTask:  (id) => request('DELETE', `/tasks/${id}`),
};
