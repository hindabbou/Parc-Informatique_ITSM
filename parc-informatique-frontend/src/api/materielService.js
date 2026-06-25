import api from './axios'

export const materielService = {
  getAll: () => api.get('/materiels').then(r => r.data),
  getById: (id) => api.get(`/materiels/${id}`).then(r => r.data),
  getDisponibles: () => api.get('/materiels/disponibles').then(r => r.data),
  getCritiques: () => api.get('/materiels/critiques').then(r => r.data),
  getByEtat: (etat) => api.get(`/materiels/etat/${etat}`).then(r => r.data),
  search: (q) => api.get('/materiels/search', { params: { keyword: q } }).then(r => r.data),
  create: (data) => api.post('/materiels', data).then(r => r.data),
  update: (id, data) => api.put(`/materiels/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/materiels/${id}`).then(r => r.data),
  analyser: (id) => api.post(`/materiels/${id}/analyser`).then(r => r.data),
  getIaStatut: () => api.get('/materiels/ia/statut').then(r => r.data),
  entrainerModele: () => api.post('/materiels/ia/entrainer').then(r => r.data),
}
