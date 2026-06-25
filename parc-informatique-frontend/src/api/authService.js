import api from './axios'

export const authService = {
  login: (email, motDePasse) =>
    api.post('/auth/login', { email, motDePasse }).then(r => r.data),
}
