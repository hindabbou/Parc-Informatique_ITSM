import api from './axios'

export const maintenanceService = {
  getAll: () => api.get('/maintenances').then(r => r.data),
  getById: (id) => api.get(`/maintenances/${id}`).then(r => r.data),
  getByTechnicien: (id) => api.get(`/maintenances/technicien/${id}`).then(r => r.data),
  getByMateriel: (id) => api.get(`/maintenances/materiel/${id}`).then(r => r.data),
  getCoutTotal: (id) => api.get(`/maintenances/materiel/${id}/cout-total`).then(r => r.data),
  create: (data) => api.post('/maintenances', data).then(r => r.data),
  cloturer: (id, resultat) =>
    api.patch(`/maintenances/${id}/cloturer`, { resultat }).then(r => r.data),
}
