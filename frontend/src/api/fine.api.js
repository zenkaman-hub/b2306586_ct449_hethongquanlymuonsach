import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const fineApi = {
  async getMyFines(params = {}) {
    const { data } = await apiClient.get('/fines/my-fines', { params: cleanParams(params) })
    return data
  },

  async getList(params = {}) {
    const { data } = await apiClient.get('/fines', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/fines/${id}`)
    return data
  },

  async pay(id, payload) {
    const { data } = await apiClient.post(`/fines/${id}/pay`, payload)
    return data
  },

  async waive(id, payload) {
    const { data } = await apiClient.patch(`/fines/${id}/waive`, payload)
    return data
  },

  async cancel(id, payload) {
    const { data } = await apiClient.patch(`/fines/${id}/cancel`, payload)
    return data
  },
}
