import api from './axios'

export const userService = {
  getAll: () => api.get('/users').then(r => r.data),
  getById: (id) => api.get(`/users/${id}`).then(r => r.data),
  getAdmins: () => api.get('/users/admins').then(r => r.data),
  getTechniciens: () => api.get('/users/techniciens').then(r => r.data),
  getEmployes: () => api.get('/users/employes').then(r => r.data),
  create: (data) => api.post('/users', data).then(r => r.data),
  toggleActif: (id) => api.patch(`/users/${id}/toggle-actif`).then(r => r.data),
  changerMdp: (id, data) => api.patch(`/users/${id}/changer-mdp`, data).then(r => r.data),
  // Alias utilisé par Profile.jsx
  changePassword: (id, ancienMdp, nouveauMdp) =>
    api.patch(`/users/${id}/changer-mdp`, { ancienMdp, nouveauMdp }).then(r => r.data),
}
