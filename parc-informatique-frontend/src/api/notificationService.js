import api from './axios'

export const notificationService = {
  // Paginated — retourne { content, totalElements, totalPages, ... }
  getByUser: (userId, page = 0, size = 30) =>
    api.get(`/notifications/user/${userId}`, { params: { page, size } }).then(r => r.data),
  countUnread: (userId) =>
    api.get(`/notifications/user/${userId}/count`).then(r => r.data),
  markRead: (id) =>
    api.patch(`/notifications/${id}/lue`).then(r => r.data),
  markAllRead: (userId) =>
    api.patch(`/notifications/user/${userId}/tout-lire`).then(r => r.data),
}
