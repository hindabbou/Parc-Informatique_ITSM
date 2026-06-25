import api from './axios'

export const logService = {
  getAll: (page = 0, size = 50) =>
    api.get('/logs', { params: { page, size } }).then(r => r.data),
  getByUser: (id) => api.get(`/logs/user/${id}`).then(r => r.data),
}
