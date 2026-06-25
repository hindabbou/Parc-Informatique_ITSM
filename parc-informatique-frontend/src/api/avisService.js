import api from './axios'

export const avisService = {
  getAll:            ()           => api.get('/avis').then(r => r.data),
  getStats:          ()           => api.get('/avis/stats').then(r => r.data),
  getStatsTech:      (id)         => api.get(`/avis/technicien/${id}`).then(r => r.data),
  getMesAvis:        ()           => api.get('/avis/mes-avis').then(r => r.data),
  getMonAvisPanne:   (panneId)    => api.get(`/avis/panne/${panneId}/mon-avis`).then(r => r.data).catch(() => null),
  creer:             (data)       => api.post('/avis', data).then(r => r.data),
  modifier:          (id, data)   => api.put(`/avis/${id}`, data).then(r => r.data),
}
