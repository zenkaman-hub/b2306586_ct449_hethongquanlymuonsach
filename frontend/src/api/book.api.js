import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const bookApi = {
  async getList(params = {}) {
    const { data } = await apiClient.get('/books', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/books/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/books', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/books/${id}`, payload)
    return data
  },

  async adjustInventory(id, payload) {
    const { data } = await apiClient.patch(`/books/${id}/inventory`, payload)
    return data
  },

  async updateStatus(id, trangThaiLuuThong) {
    const { data } = await apiClient.patch(`/books/${id}/status`, { trangThaiLuuThong })
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/books/${id}`)
    return data
  },
}
