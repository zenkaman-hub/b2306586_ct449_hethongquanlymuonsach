import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api/auth.api'
import { TOKEN_KEY, USER_CACHE_KEY } from '@/api/axios'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(TOKEN_KEY) || '')
  const cached = (() => {
    try {
      return JSON.parse(localStorage.getItem(USER_CACHE_KEY) || 'null')
    } catch {
      return null
    }
  })()

  const taiKhoan = ref(cached?.taiKhoan || null)
  const hoSo = ref(cached?.hoSo || null)
  const isInitialized = ref(false)

  const isAuthenticated = computed(() => Boolean(token.value && taiKhoan.value))
  const vaiTro = computed(() => taiKhoan.value?.vaiTro || null)
  const isAdmin = computed(() => vaiTro.value === 'QUAN_TRI')
  const isLibrarian = computed(() => vaiTro.value === 'THU_THU')
  const isStaff = computed(() => ['QUAN_TRI', 'THU_THU'].includes(vaiTro.value))
  const isReader = computed(() => vaiTro.value === 'DOC_GIA')
  const isReaderRestricted = computed(
    () => isReader.value && hoSo.value?.trangThaiQuyenMuon === 'BI_HAN_CHE'
  )

  const displayName = computed(() => {
    if (!taiKhoan.value) return 'Khách'
    if (hoSo.value?.hoTenNV) return hoSo.value.hoTenNV
    if (hoSo.value?.hoLot || hoSo.value?.ten) {
      return `${hoSo.value.hoLot || ''} ${hoSo.value.ten || ''}`.trim()
    }
    return taiKhoan.value.tenDangNhap
  })

  const defaultHomeRoute = computed(() => {
    if (isStaff.value) return '/staff/dashboard'
    if (isReader.value) return '/reader/books'
    return '/books'
  })

  function persistSession(newToken, newTaiKhoan, newHoSo) {
    token.value = newToken
    taiKhoan.value = newTaiKhoan
    hoSo.value = newHoSo || null
    localStorage.setItem(TOKEN_KEY, newToken)
    localStorage.setItem(
      USER_CACHE_KEY,
      JSON.stringify({ taiKhoan: newTaiKhoan, hoSo: newHoSo || null })
    )
  }

  function clearSession() {
    token.value = ''
    taiKhoan.value = null
    hoSo.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_CACHE_KEY)
  }

  async function login(credentials) {
    const res = await authApi.login(credentials)
    const { token: jwt, taiKhoan: account, hoSo: profile } = res.data
    persistSession(jwt, account, profile)
    return res
  }

  async function register(payload) {
    const res = await authApi.register(payload)
    const { token: jwt, taiKhoan: account, hoSo: profile, hoSoDocGia } = res.data
    persistSession(jwt, account, profile || hoSoDocGia)
    return res
  }

  async function fetchMe() {
    if (!token.value) return null
    const res = await authApi.getMe()
    const { taiKhoan: account, hoSo: profile, hoSoDocGia } = res.data
    persistSession(token.value, account, profile || hoSoDocGia)
    return res.data
  }

  async function initAuth() {
    if (isInitialized.value) return
    if (token.value) {
      try {
        await fetchMe()
      } catch (err) {
        const status = err.response?.status
        if (status === 401 || status === 403) {
          clearSession()
        }
      }
    }
    isInitialized.value = true
  }

  async function logout() {
    try {
      if (token.value) {
        await authApi.logout()
      }
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất, luôn xóa phiên cục bộ
    } finally {
      clearSession()
    }
  }

  return {
    token,
    taiKhoan,
    hoSo,
    isInitialized,
    isAuthenticated,
    vaiTro,
    isAdmin,
    isLibrarian,
    isStaff,
    isReader,
    isReaderRestricted,
    displayName,
    defaultHomeRoute,
    login,
    register,
    fetchMe,
    initAuth,
    logout,
    clearSession,
  }
})
