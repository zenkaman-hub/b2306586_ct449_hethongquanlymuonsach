import axios from 'axios'

const TOKEN_KEY = 'webquanlymuonsach_token'
const USER_CACHE_KEY = 'webquanlymuonsach_user'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
})

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

const AUTH_EXPIRED_CODES = [
  'CHUA_XAC_THUC',
  'TOKEN_KHONG_HOP_LE',
  'TOKEN_HET_HAN',
  'TOKEN_HET_HIEU_LUC',
  'TAI_KHOAN_KHONG_TON_TAI',
]

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const errorCode = error.response?.data?.errorCode
    const isAuthEndpoint = error.config?.url?.includes('/auth/login')

    if (
      !isAuthEndpoint &&
      ((status === 401 && AUTH_EXPIRED_CODES.includes(errorCode)) ||
        (status === 403 && errorCode === 'TAI_KHOAN_BI_KHOA'))
    ) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_CACHE_KEY)
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    return Promise.reject(error)
  }
)

export { TOKEN_KEY, USER_CACHE_KEY }
export default apiClient
