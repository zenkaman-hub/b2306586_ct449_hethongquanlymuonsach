import apiClient from './axios'

export const authApi = {
  async login(payload) {
    const { data } = await apiClient.post('/auth/login', payload)
    return data
  },

  async register(payload) {
    const { data } = await apiClient.post('/auth/register', payload)
    return data
  },

  async getMe() {
    const { data } = await apiClient.get('/auth/me')
    return data
  },

  async changePassword(payload) {
    const { data } = await apiClient.put('/auth/change-password', payload)
    return data
  },

  async logout() {
    const { data } = await apiClient.post('/auth/logout')
    return data
  },
}
