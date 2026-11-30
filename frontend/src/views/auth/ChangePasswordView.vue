<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '@/api/auth.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const form = reactive({
  matKhauHienTai: '',
  matKhauMoi: '',
  xacNhanMatKhauMoi: '',
})

const showPass = reactive({
  hienTai: false,
  moi: false,
  xacNhan: false,
})

const loading = ref(false)
const errorMessage = ref('')
const fieldErrors = reactive({})

function clearErrors() {
  errorMessage.value = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function validateClient() {
  let valid = true
  if (!form.matKhauHienTai) {
    fieldErrors.matKhauHienTai = 'Vui lòng nhập mật khẩu hiện tại.'
    valid = false
  }
  if (!form.matKhauMoi || form.matKhauMoi.length < 6) {
    fieldErrors.matKhauMoi = 'Mật khẩu mới phải có tối thiểu 6 ký tự.'
    valid = false
  } else if (form.matKhauMoi === form.matKhauHienTai) {
    fieldErrors.matKhauMoi = 'Mật khẩu mới không được trùng mật khẩu hiện tại.'
    valid = false
  }
  if (!form.xacNhanMatKhauMoi) {
    fieldErrors.xacNhanMatKhauMoi = 'Vui lòng nhập lại mật khẩu mới.'
    valid = false
  } else if (form.matKhauMoi !== form.xacNhanMatKhauMoi) {
    fieldErrors.xacNhanMatKhauMoi = 'Xác nhận mật khẩu mới không khớp.'
    valid = false
  }
  return valid
}

async function handleSubmit() {
  clearErrors()
  if (!validateClient()) return

  loading.value = true
  try {
    await authApi.changePassword({
      matKhauHienTai: form.matKhauHienTai,
      matKhauMoi: form.matKhauMoi,
    })
    toastStore.success('Đổi mật khẩu thành công!')
    form.matKhauHienTai = ''
    form.matKhauMoi = ''
    form.xacNhanMatKhauMoi = ''
  } catch (err) {
    const resData = err.response?.data
    errorMessage.value = resData?.message || 'Đổi mật khẩu thất bại.'
    if (resData?.errorCode === 'MAT_KHAU_HIEN_TAI_KHONG_DUNG') {
      fieldErrors.matKhauHienTai = resData.message
    }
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
  <div class="admin-card mx-auto" style="max-width: 520px">
    <div class="p-4">
      <h2 class="h5 fw-bold mb-3">
        <i class="fas fa-key text-primary me-2"></i>Đổi mật khẩu
      </h2>

      <div v-if="errorMessage" class="alert alert-danger py-2 px-3 small" role="alert">
        <i class="fas fa-circle-exclamation me-1"></i>{{ errorMessage }}
      </div>

      <form @submit.prevent="handleSubmit" novalidate>
        <div class="mb-3">
          <label for="matKhauHienTai" class="form-label">
            Mật khẩu hiện tại <span class="text-danger">*</span>
          </label>
          <div class="input-group has-validation">
            <input
              id="matKhauHienTai"
              v-model="form.matKhauHienTai"
              :type="showPass.hienTai ? 'text' : 'password'"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.matKhauHienTai }"
              autocomplete="current-password"
              :disabled="loading"
              required
            />
            <button
              type="button"
              class="btn btn-outline-secondary"
              :class="{ 'text-primary border-primary': showPass.hienTai }"
              :title="showPass.hienTai ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
              @click="showPass.hienTai = !showPass.hienTai"
            >
              <i class="fas" :class="showPass.hienTai ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
            <div v-if="fieldErrors.matKhauHienTai" class="invalid-feedback">
              {{ fieldErrors.matKhauHienTai }}
            </div>
          </div>
        </div>

        <div class="mb-3">
          <label for="matKhauMoi" class="form-label">
            Mật khẩu mới <span class="text-danger">*</span>
          </label>
          <div class="input-group has-validation">
            <input
              id="matKhauMoi"
              v-model="form.matKhauMoi"
              :type="showPass.moi ? 'text' : 'password'"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.matKhauMoi }"
              placeholder="Tối thiểu 6 ký tự"
              autocomplete="new-password"
              :disabled="loading"
              required
            />
            <button
              type="button"
              class="btn btn-outline-secondary"
              :class="{ 'text-primary border-primary': showPass.moi }"
              :title="showPass.moi ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
              @click="showPass.moi = !showPass.moi"
            >
              <i class="fas" :class="showPass.moi ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
            <div v-if="fieldErrors.matKhauMoi" class="invalid-feedback">
              {{ fieldErrors.matKhauMoi }}
            </div>
          </div>
        </div>

        <div class="mb-4">
          <label for="xacNhanMatKhauMoi" class="form-label">
            Xác nhận mật khẩu mới <span class="text-danger">*</span>
          </label>
          <div class="input-group has-validation">
            <input
              id="xacNhanMatKhauMoi"
              v-model="form.xacNhanMatKhauMoi"
              :type="showPass.xacNhan ? 'text' : 'password'"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.xacNhanMatKhauMoi }"
              autocomplete="new-password"
              :disabled="loading"
              required
            />
            <button
              type="button"
              class="btn btn-outline-secondary"
              :class="{ 'text-primary border-primary': showPass.xacNhan }"
              :title="showPass.xacNhan ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
              @click="showPass.xacNhan = !showPass.xacNhan"
            >
              <i class="fas" :class="showPass.xacNhan ? 'fa-eye-slash' : 'fa-eye'"></i>
            </button>
            <div v-if="fieldErrors.xacNhanMatKhauMoi" class="invalid-feedback">
              {{ fieldErrors.xacNhanMatKhauMoi }}
            </div>
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2">
          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="loading"
            @click="router.push(authStore.defaultHomeRoute)"
          >
            Quay lại
          </button>
          <button type="submit" class="btn btn-primary" :disabled="loading">
            <i class="fas me-1" :class="loading ? 'fa-spinner fa-spin' : 'fa-key'"></i>
            {{ loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
