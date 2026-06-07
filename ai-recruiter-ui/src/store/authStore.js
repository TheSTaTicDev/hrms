import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  token: sessionStorage.getItem('token') || null,
  role: sessionStorage.getItem('role') || null,
  userId: sessionStorage.getItem('userId') || null,
  name: sessionStorage.getItem('name') || null,
  email: sessionStorage.getItem('email') || null,
  employeeId: sessionStorage.getItem('employeeId') || null,
  designation: sessionStorage.getItem('designation') || null,

  setAuth: (token, role, userId, extra = {}) => {
    sessionStorage.setItem('token', token)
    sessionStorage.setItem('role', role)
    if (userId) sessionStorage.setItem('userId', userId)
    if (extra.name) sessionStorage.setItem('name', extra.name)
    if (extra.email) sessionStorage.setItem('email', extra.email)
    if (extra.employeeId) sessionStorage.setItem('employeeId', extra.employeeId)
    if (extra.designation) sessionStorage.setItem('designation', extra.designation)
    set({ token, role, userId, ...extra })
  },

  clearAuth: () => {
    sessionStorage.clear()
    set({ token: null, role: null, userId: null, name: null, email: null, employeeId: null, designation: null })
  }
}))