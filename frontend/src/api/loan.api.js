import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const loanApi = {
  async getMyHistory(params = {}) {
    const { data } = await apiClient.get('/loans/my-history', { params: cleanParams(params) })
    return data
  },

  async getOverdueItems(params = {}) {
    const { data } = await apiClient.get('/loans/overdue-items', { params: cleanParams(params) })
    return data
  },

  async getList(params = {}) {
    const { data } = await apiClient.get('/loans', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/loans/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/loans', payload)
    return data
  },

  async returnBooks(id, payload) {
    const { data } = await apiClient.post(`/loans/${id}/return`, payload)
    return data
  },

  async extendBook(id, payload) {
    const { data } = await apiClient.post(`/loans/${id}/extend`, payload)
    return data
  },

  async cancel(id, payload) {
    const { data } = await apiClient.patch(`/loans/${id}/cancel`, payload)
    return data
  },
}
