import { create } from 'zustand'

const stored = localStorage.getItem('user')

export const useAuthStore = create((set) => ({
  user: stored ? JSON.parse(stored) : null,
  token: localStorage.getItem('token') || null,

  login: (userData, token) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    set({ user: userData, token })
  },

  logout: () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ user: null, token: null })
  },

  isAdmin: () => {
    const state = useAuthStore.getState()
    return state.user?.role === 'ADMIN'
  },

  isTechnicien: () => {
    const state = useAuthStore.getState()
    return state.user?.role === 'TECHNICIEN'
  },

  isEmploye: () => {
    const state = useAuthStore.getState()
    return state.user?.role === 'EMPLOYE'
  },
}))
