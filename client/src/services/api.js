import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Auth
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me')
};

// Users & Orgs
export const userOrgApi = {
  getUserProfile: (username) => api.get(`/users/${username}`),
  updateMe: (data) => api.patch('/users/me', data),
  createOrg: (data) => api.post('/organizations', data),
  getOrg: (slug) => api.get(`/organizations/${slug}`),
  getAllOrgs: () => api.get('/organizations'),
  addOrgMember: (orgId, data) => api.post(`/organizations/${orgId}/members`, data)
};

export const orgAPI = {
  getAll: () => api.get('/organizations'),
  getOne: (slug) => api.get(`/organizations/${slug}`),
  create: (data) => api.post('/organizations', data),
  addMember: (orgId, data) => api.post(`/organizations/${orgId}/members`, data)
};

// Repositories
export const repoApi = {
  getRepositories: (params) => api.get('/repositories', { params }),
  createRepository: (data) => api.post('/repositories', data),
  getRepoDetail: (owner, repo) => api.get(`/repositories/${owner}/${repo}`),
  updateRepository: (owner, repo, data) => api.patch(`/repositories/${owner}/${repo}`, data),
  deleteRepository: (owner, repo) => api.delete(`/repositories/${owner}/${repo}`),
  getCollaborators: (owner, repo) => api.get(`/repositories/${owner}/${repo}/collaborators`),
  addCollaborator: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/collaborators`, data),
  removeCollaborator: (owner, repo, userId) => api.delete(`/repositories/${owner}/${repo}/collaborators/${userId}`)
};

export const repoAPI = {
  create: (data) => api.post('/repositories', data),
  getAll: (params) => api.get('/repositories', { params }),
  getOne: (owner, repo) => api.get(`/repositories/${owner}/${repo}`)
};

// Git operations
export const gitApi = {
  getBranches: (owner, repo) => api.get(`/repositories/${owner}/${repo}/branches`),
  createBranch: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/branches`, data),
  deleteBranch: (owner, repo, branch) => api.delete(`/repositories/${owner}/${repo}/branches/${branch}`),
  getCommits: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/commits`, { params }),
  getCommitDetail: (owner, repo, sha) => api.get(`/repositories/${owner}/${repo}/commits/${sha}`),
  getTree: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/tree`, { params }),
  getBlob: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/blob`, { params }),
  getDiff: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/diff`, { params }),
  compare: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/compare`, { params }),
  commitFile: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/files`, data)
};

// Issues
export const issueApi = {
  getIssues: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/issues`, { params }),
  createIssue: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/issues`, data),
  getIssueDetail: (id) => api.get(`/issues/${id}`),
  updateIssue: (id, data) => api.patch(`/issues/${id}`, data),
  addComment: (id, data) => api.post(`/issues/${id}/comments`, data)
};

// Pull Requests
export const prApi = {
  getPullRequests: (owner, repo, params) => api.get(`/repositories/${owner}/${repo}/pulls`, { params }),
  createPullRequest: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/pulls`, data),
  getPullRequestDetail: (id) => api.get(`/pulls/${id}`),
  updatePullRequest: (id, data) => api.patch(`/pulls/${id}`, data),
  getDiff: (id) => api.get(`/pulls/${id}/diff`),
  submitReview: (id, data) => api.post(`/pulls/${id}/reviews`, data),
  addComment: (id, data) => api.post(`/pulls/${id}/comments`, data),
  resolveComment: (commentId) => api.patch(`/pulls/comments/${commentId}/resolve`),
  dismissReview: (reviewId, data) => api.post(`/pulls/reviews/${reviewId}/dismiss`, data),
  getMergeEligibility: (id) => api.get(`/pulls/${id}/merge-eligibility`),
  merge: (id, data) => api.post(`/pulls/${id}/merge`, data)
};

// Branch Protection & Checks
export const governanceApi = {
  getRules: (owner, repo) => api.get(`/repositories/${owner}/${repo}/branch-protection`),
  createRule: (owner, repo, data) => api.post(`/repositories/${owner}/${repo}/branch-protection`, data),
  updateRule: (id, data) => api.patch(`/branch-protection/${id}`, data),
  deleteRule: (id) => api.delete(`/branch-protection/${id}`),
  getChecks: (prId) => api.get(`/pulls/${prId}/checks`),
  triggerChecks: (prId, data) => api.post(`/pulls/${prId}/checks`, data),
  updateCheckRun: (id, data) => api.patch(`/checks/${id}`, data)
};

// Notifications & Search
export const searchAndNotifApi = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post('/notifications/read-all'),
  search: (params) => api.get('/search', { params }),
  getActivity: (params) => api.get('/activity', { params })
};

export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.post(`/notifications/${id}/read`),
  markAllAsRead: () => api.post('/notifications/read-all')
};

export const searchAPI = {
  search: (params) => api.get('/search', { params })
};

export default api;
