import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const employeeApi = {
  async getMe() {
    const { data } = await apiClient.get('/employees/me')
    return data
  },

  async getList(params = {}) {
    const { data } = await apiClient.get('/employees', { params: cleanParams(params) })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/employees/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/employees', payload)
    return data
  },

  async update(id, payload) {
    const { data } = await apiClient.put(`/employees/${id}`, payload)
    return data
  },

  async updateWorkStatus(id, payload) {
    const { data } = await apiClient.patch(`/employees/${id}/work-status`, payload)
    return data
  },

  async updateAccountStatus(id, payload) {
    const { data } = await apiClient.patch(`/employees/${id}/account-status`, payload)
    return data
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/employees/${id}`)
    return data
  },
}
