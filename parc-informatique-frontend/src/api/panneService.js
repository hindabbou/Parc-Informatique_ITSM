import api from './axios'

export const panneService = {
  getAll: () => api.get('/pannes').then(r => r.data),
  getById: (id) => api.get(`/pannes/${id}`).then(r => r.data),
  getByStatut: (statut) => api.get(`/pannes/statut/${statut}`).then(r => r.data),
  getByEmploye: (id) => api.get(`/pannes/employe/${id}`).then(r => r.data),
  getByTechnicien: (id) => api.get(`/pannes/technicien/${id}`).then(r => r.data),
  getByMateriel: (id) => api.get(`/pannes/materiel/${id}`).then(r => r.data),
  create: (data) => api.post('/pannes', data).then(r => r.data),
  assigner: (id, technicienId) =>
    api.patch(`/pannes/${id}/assigner/${technicienId}`).then(r => r.data),
  resoudre: (id) => api.patch(`/pannes/${id}/resoudre`).then(r => r.data),
  demarrer: (id) => api.patch(`/pannes/${id}/demarrer`).then(r => r.data),
  fermer: (id) => api.patch(`/pannes/${id}/fermer`).then(r => r.data),
}
