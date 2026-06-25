import api from './axios'

export const demandeService = {
  getAll: () => api.get('/demandes').then(r => r.data),
  getEnAttente: () => api.get('/demandes/en-attente').then(r => r.data),
  getByEmploye: (id) => api.get(`/demandes/employe/${id}`).then(r => r.data),
  getById: (id) => api.get(`/demandes/${id}`).then(r => r.data),
  create: (data) => api.post('/demandes', data).then(r => r.data),
  traiter: (id, data) => api.patch(`/demandes/${id}/traiter`, data).then(r => r.data),
}
