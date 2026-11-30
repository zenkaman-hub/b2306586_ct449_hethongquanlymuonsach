import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const publisherApi = {
  async getList(params = {}) {
    const { data } = await apiClient.get('/publishers', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/publishers/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/publishers', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/publishers/${id}`, payload)
    return data
  },

  async updateStatus(id, trangThai) {
    const { data } = await apiClient.patch(`/publishers/${id}/status`, { trangThai })
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/publishers/${id}`)
    return data
  },
}
