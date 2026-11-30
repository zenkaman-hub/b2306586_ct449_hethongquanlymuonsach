import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const readerApi = {
  async getMe() {
    const { data } = await apiClient.get('/readers/me')
    return data
  },

  async updateMe(payload) {
    const { data } = await apiClient.put('/readers/me', payload)
    return data
  },

  async getList(params = {}) {
    const { data } = await apiClient.get('/readers', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/readers/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/readers', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/readers/${id}`, payload)
    return data
  },

  async updateBorrowingStatus(id, payload) {
    const { data } = await apiClient.patch(`/readers/${id}/borrowing-status`, payload)
    return data
  },

  async updateAccountStatus(id, payload) {
    const { data } = await apiClient.patch(`/readers/${id}/account-status`, payload)
    return data
  },

  async updateProfileStatus(id, payload) {
    const { data } = await apiClient.patch(`/readers/${id}/profile-status`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/readers/${id}`)
    return data
  },
}
