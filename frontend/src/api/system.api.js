import apiClient from './axios'

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  )
}

export const systemApi = {
  async getSettings() {
    const { data } = await apiClient.get('/settings')
    return data
  },

  async updateSettings(payload) {
    const { data } = await apiClient.put('/settings', payload)
    return data
  },

  async getAuditLogs(params = {}) {
    const { data } = await apiClient.get('/audit-logs', { params: cleanParams(params) })
    return data
  },

  async getAuditLogById(id) {
    const { data } = await apiClient.get(`/audit-logs/${id}`)
    return data
  },

  async getDashboardSummary() {
    const { data } = await apiClient.get('/dashboard/summary')
    return data
  },
}
