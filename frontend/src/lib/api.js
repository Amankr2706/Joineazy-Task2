const RAW = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BASE = RAW.endsWith('/api') ? RAW : `${RAW}/api`;
const TOKEN_KEY = 'joineazy_token';

async function request(method, path, body) {
  const token = localStorage.getItem(TOKEN_KEY);
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) localStorage.removeItem(TOKEN_KEY);
    throw new Error(data.message || 'Something went wrong.');
  }
  return data;
}

const get = (path) => request('GET', path);
const post = (path, body = {}) => request('POST', path, body);
const put = (path, body) => request('PUT', path, body);
const del = (path) => request('DELETE', path);

function saveSession({ token, user, redirectTo }) {
  localStorage.setItem(TOKEN_KEY, token);
  return { ...user, redirectTo };
}

export const api = {
  /* auth */
  login: async (email, password) =>
    saveSession(await post('/auth/login', { email, password })),
  register: async (details) =>
    saveSession(await post('/auth/register', details)),
  me: async () => (await get('/auth/me')).user,
  logout: () => localStorage.removeItem(TOKEN_KEY),

  /* student: courses */
  studentCourses: () => get('/student/courses'),
  studentCourse: (id) => get(`/student/courses/${id}`),
  enroll: (courseId) => post(`/student/courses/${courseId}/enroll`),

  /* student: groups (one group per course) */
  listUngrouped: (courseId) => get(`/student/courses/${courseId}/ungrouped`),
  createGroup: (courseId, name) =>
    post(`/student/courses/${courseId}/groups`, { name }),
  addMember: (courseId, identifier) =>
    post(`/student/courses/${courseId}/group/members`, { identifier }),
  cancelInvite: (courseId, email) =>
    del(`/student/courses/${courseId}/group/invites?email=${encodeURIComponent(email)}`),
  removeMember: (courseId, memberId) =>
    del(`/student/courses/${courseId}/group/members/${memberId}`),
  leaveGroup: (courseId) => post(`/student/courses/${courseId}/group/leave`),
  rejoinGroup: (groupId) => post(`/student/groups/${groupId}/rejoin`),

  /* student: assignments */
  studentAssignments: () => get('/student/assignments'),
  studentAssignment: (id) => get(`/student/assignments/${id}`),
  confirmSubmission: (assignmentId) =>
    post(`/student/assignments/${assignmentId}/confirm`),

  /* professor */
  adminOverview: () => get('/admin/overview'),
  adminCourse: (id) => get(`/admin/courses/${id}`),
  saveCourse: (data) =>
    data.id ? put(`/admin/courses/${data.id}`, data) : post('/admin/courses', data),
  adminAssignment: (id, status) =>
    get(`/admin/assignments/${id}${status && status !== 'all' ? `?status=${status}` : ''}`),
  saveAssignment: (data) =>
    data.id
      ? put(`/admin/assignments/${data.id}`, data)
      : post('/admin/assignments', data),
  deleteAssignment: (id) => del(`/admin/assignments/${id}`),

  /* demo helper */
  resetDemo: () => post('/reset'),
};
