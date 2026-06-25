import api from './axios'

export const affectationService = {
  getAll:             ()           => api.get('/affectations').then(r => r.data),
  getById:            (id)         => api.get(`/affectations/${id}`).then(r => r.data),
  getByEmploye:       (id)         => api.get(`/affectations/employe/${id}`).then(r => r.data),
  getByEmployeActives:(id)         => api.get(`/affectations/employe/${id}/actives`).then(r => r.data),
  getByMateriel:      (id)         => api.get(`/affectations/materiel/${id}`).then(r => r.data),
  getEnRetard:        ()           => api.get('/affectations/en-retard').then(r => r.data),
  getARestituer:      ()           => api.get('/affectations/a-restituer').then(r => r.data),
  getStatistiques:    ()           => api.get('/affectations/statistiques').then(r => r.data),
  create:             (data)       => api.post('/affectations', data).then(r => r.data),
  desaffecter:        (id)         => api.patch(`/affectations/${id}/desaffecter`).then(r => r.data),
  restituer:          (id, date)   => api.post(`/affectations/${id}/restitution`,
                                        date ? { dateRetourEffective: date } : {}).then(r => r.data),
}
