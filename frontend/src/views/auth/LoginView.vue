<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const form = reactive({
  tenDangNhap: '',
  matKhau: '',
})

const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const isLockedAccount = ref(false)
const fieldErrors = reactive({})

function clearErrors() {
  errorMessage.value = ''
  isLockedAccount.value = false
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function getSafeRedirectTarget(redirect) {
  if (typeof redirect !== 'string' || !redirect.startsWith('/') || redirect.startsWith('//')) {
    return authStore.defaultHomeRoute
  }
  const resolved = router.resolve(redirect)
  if (!resolved.matched.length || resolved.name === 'notfound' || resolved.name === 'forbidden') {
    return authStore.defaultHomeRoute
  }
  const requiredRoles = resolved.meta?.roles
  if (Array.isArray(requiredRoles) && requiredRoles.length > 0) {
    if (!requiredRoles.includes(authStore.vaiTro)) {
      return authStore.defaultHomeRoute
    }
  }
  return redirect
}

async function handleSubmit() {
  clearErrors()

  if (!form.tenDangNhap.trim()) {
    fieldErrors.tenDangNhap = 'Vui lòng nhập tên đăng nhập.'
  }
  if (!form.matKhau) {
    fieldErrors.matKhau = 'Vui lòng nhập mật khẩu.'
  }
  if (fieldErrors.tenDangNhap || fieldErrors.matKhau) {
    errorMessage.value = 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.'
    return
  }

  loading.value = true
  try {
    await authStore.login({
      tenDangNhap: form.tenDangNhap.trim(),
      matKhau: form.matKhau,
    })

    toastStore.success(`Chào mừng ${authStore.displayName} quay trở lại!`)
    router.push(getSafeRedirectTarget(route.query.redirect))
  } catch (err) {
    const resData = err.response?.data
    isLockedAccount.value = resData?.errorCode === 'TAI_KHOAN_BI_KHOA'
    errorMessage.value =
      resData?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra kết nối máy chủ.'
    if (Array.isArray(resData?.details)) {
      resData.details.forEach((d) => {
        if (d.field) fieldErrors[d.field] = d.message
      })
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="admin-card mx-auto login-card">
    <div class="p-4">
      <h2 class="h5 fw-bold text-center mb-4">Đăng nhập hệ thống</h2>

      <div
        v-if="errorMessage"
        class="alert alert-danger py-2 px-3 small d-flex align-items-start gap-2"
        :class="{ 'border-danger': isLockedAccount }"
        role="alert"
      >
        <i
          class="fas mt-1"
          :class="isLockedAccount ? 'fa-lock' : 'fa-circle-exclamation'"
        ></i>
        <div>
          <strong v-if="isLockedAccount" class="d-block">Tài khoản đã bị khóa</strong>
          {{ errorMessage }}
        </div>
      </div>

      <form @submit.prevent="handleSubmit" novalidate>
        <div class="mb-3">
          <label for="tenDangNhap" class="form-label">Tên đăng nhập</label>
          <div class="input-group has-validation">
            <span class="input-group-text bg-light text-secondary">
              <i class="fas fa-user"></i>
            </span>
            <input
              id="tenDangNhap"
              v-model="form.tenDangNhap"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.tenDangNhap }"
              placeholder="Nhập tên đăng nhập"
              autocomplete="username"
              :disabled="loading"
              required
            />
            <div v-if="fieldErrors.tenDangNhap" class="invalid-feedback">
              {{ fieldErrors.tenDangNhap }}
            </div>
          </div>
        </div>

        <div class="mb-3">
          <label for="matKhau" class="form-label">Mật khẩu</label>
          <div class="input-group has-validation">
            <span class="input-group-text bg-light text-secondary">
              <i class="fas fa-lock"></i>
            </span>
            <input
              id="matKhau"
              v-model="form.matKhau"
              :type="showPassword ? 'text' : 'password'"
              class="form-control password-input"
              :class="{ 'is-invalid': fieldErrors.matKhau }"
              placeholder="Nhập mật khẩu"
              autocomplete="current-password"
              :disabled="loading"
              required
            />
            <button
              type="button"
              class="btn btn-password-toggle"
              :class="{ 'text-primary': showPassword }"
              :title="showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
              @click="showPassword = !showPassword"
            >
              <i class="fas" :class="showPassword ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
            <div v-if="fieldErrors.matKhau" class="invalid-feedback">
              {{ fieldErrors.matKhau }}
            </div>
          </div>
        </div>

        <button type="submit" class="btn btn-primary w-100 py-2 mt-2" :disabled="loading">
          <i v-if="loading" class="fas fa-spinner fa-spin me-1"></i>
          {{ loading ? 'Đang đăng nhập...' : 'Đăng nhập' }}
        </button>
      </form>

      <div class="text-center mt-3 pt-3 border-top small">
        <span class="text-muted">Chưa có tài khoản độc giả? </span>
        <RouterLink to="/register" class="fw-semibold text-decoration-none">
          Đăng ký ngay
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-card {
  max-width: 420px;
}

.password-input {
  border-right: 0;
  border-top-right-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}

.btn-password-toggle {
  background-color: #ffffff;
  border: 1px solid var(--bs-border-color, #dee2e6);
  border-left: 0;
  border-top-left-radius: 0 !important;
  border-bottom-left-radius: 0 !important;
  color: #6c757d;
}

.btn-password-toggle:hover {
  background-color: #f8f9fa;
  color: var(--color-primary);
}
</style>
