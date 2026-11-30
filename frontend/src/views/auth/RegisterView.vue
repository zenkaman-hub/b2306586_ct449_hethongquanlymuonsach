<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import { PHAI_OPTIONS } from '@/utils/constants'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const form = reactive({
  tenDangNhap: '',
  email: '',
  matKhau: '',
  xacNhanMatKhau: '',
  hoLot: '',
  ten: '',
  ngaySinh: '',
  phai: 'NAM',
  dienThoai: '',
  diaChi: '',
})

const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')
const fieldErrors = reactive({})

function clearErrors() {
  errorMessage.value = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function validateClient() {
  let valid = true
  const username = form.tenDangNhap.trim()
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) {
    fieldErrors.tenDangNhap = 'Tên đăng nhập gồm 3–30 ký tự (chữ, số, _, ., -).'
    valid = false
  }
  const email = form.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldErrors.email = 'Địa chỉ email không đúng định dạng.'
    valid = false
  }
  if (!form.matKhau || form.matKhau.length < 6) {
    fieldErrors.matKhau = 'Mật khẩu tối thiểu 6 ký tự.'
    valid = false
  }
  if (form.matKhau !== form.xacNhanMatKhau) {
    fieldErrors.xacNhanMatKhau = 'Mật khẩu xác nhận không khớp.'
    valid = false
  }
  if (!form.hoLot.trim()) {
    fieldErrors.hoLot = 'Vui lòng nhập họ lót.'
    valid = false
  }
  if (!form.ten.trim()) {
    fieldErrors.ten = 'Vui lòng nhập tên.'
    valid = false
  }
  if (!/^\d{8,15}$/.test(form.dienThoai.trim())) {
    fieldErrors.dienThoai = 'Số điện thoại phải gồm 8–15 chữ số.'
    valid = false
  }
  return valid
}

async function handleSubmit() {
  clearErrors()
  if (!validateClient()) return

  loading.value = true
  try {
    const payload = {
      tenDangNhap: form.tenDangNhap.trim(),
      matKhau: form.matKhau,
      hoLot: form.hoLot.trim(),
      ten: form.ten.trim(),
      dienThoai: form.dienThoai.trim(),
      phai: form.phai,
    }
    if (form.email.trim()) payload.email = form.email.trim()
    if (form.ngaySinh) payload.ngaySinh = form.ngaySinh
    if (form.diaChi.trim()) payload.diaChi = form.diaChi.trim()

    await authStore.register(payload)
    toastStore.success('Đăng ký tài khoản độc giả thành công!')
    router.push('/reader/books')
  } catch (err) {
    const resData = err.response?.data
    errorMessage.value = resData?.message || 'Đăng ký thất bại. Vui lòng thử lại.'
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
  <div class="admin-card mx-auto">
    <div class="p-4">
      <h2 class="h5 fw-bold text-center mb-1">Đăng ký tài khoản Độc giả</h2>
      <p class="text-muted text-center small mb-4">
        Tạo hồ sơ độc giả để theo dõi phiếu mượn và khoản phạt trực tuyến
      </p>

      <div v-if="errorMessage" class="alert alert-danger py-2 px-3 small" role="alert">
        <i class="fas fa-circle-exclamation me-1"></i>{{ errorMessage }}
      </div>

      <form @submit.prevent="handleSubmit" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label">Tên đăng nhập <span class="text-danger">*</span></label>
            <input
              v-model="form.tenDangNhap"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.tenDangNhap }"
              placeholder="VD: docgia03"
              :disabled="loading"
            />
            <div v-if="fieldErrors.tenDangNhap" class="invalid-feedback">
              {{ fieldErrors.tenDangNhap }}
            </div>
          </div>

          <div class="col-md-6">
            <label class="form-label">Email</label>
            <input
              v-model="form.email"
              type="email"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.email }"
              placeholder="email@example.com"
              :disabled="loading"
            />
            <div v-if="fieldErrors.email" class="invalid-feedback">
              {{ fieldErrors.email }}
            </div>
          </div>

          <div class="col-md-6">
            <label class="form-label">Mật khẩu <span class="text-danger">*</span></label>
            <div class="input-group has-validation">
              <input
                v-model="form.matKhau"
                :type="showPassword ? 'text' : 'password'"
                class="form-control password-input"
                :class="{ 'is-invalid': fieldErrors.matKhau }"
                placeholder="Tối thiểu 6 ký tự"
                :disabled="loading"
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

          <div class="col-md-6">
            <label class="form-label">Xác nhận mật khẩu <span class="text-danger">*</span></label>
            <input
              v-model="form.xacNhanMatKhau"
              :type="showPassword ? 'text' : 'password'"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.xacNhanMatKhau }"
              placeholder="Nhập lại mật khẩu"
              :disabled="loading"
            />
            <div v-if="fieldErrors.xacNhanMatKhau" class="invalid-feedback">
              {{ fieldErrors.xacNhanMatKhau }}
            </div>
          </div>

          <div class="col-md-6">
            <label class="form-label">Họ lót <span class="text-danger">*</span></label>
            <input
              v-model="form.hoLot"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.hoLot }"
              placeholder="VD: Nguyễn Thị"
              :disabled="loading"
            />
            <div v-if="fieldErrors.hoLot" class="invalid-feedback">
              {{ fieldErrors.hoLot }}
            </div>
          </div>

          <div class="col-md-6">
            <label class="form-label">Tên <span class="text-danger">*</span></label>
            <input
              v-model="form.ten"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.ten }"
              placeholder="VD: Mai"
              :disabled="loading"
            />
            <div v-if="fieldErrors.ten" class="invalid-feedback">
              {{ fieldErrors.ten }}
            </div>
          </div>

          <div class="col-md-4">
            <label class="form-label">Số điện thoại <span class="text-danger">*</span></label>
            <input
              v-model="form.dienThoai"
              type="tel"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.dienThoai }"
              placeholder="0912345678"
              :disabled="loading"
            />
            <div v-if="fieldErrors.dienThoai" class="invalid-feedback">
              {{ fieldErrors.dienThoai }}
            </div>
          </div>

          <div class="col-md-4">
            <label class="form-label">Ngày sinh</label>
            <input
              v-model="form.ngaySinh"
              type="date"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.ngaySinh }"
              :disabled="loading"
            />
            <div v-if="fieldErrors.ngaySinh" class="invalid-feedback">
              {{ fieldErrors.ngaySinh }}
            </div>
          </div>

          <div class="col-md-4">
            <label class="form-label">Giới tính</label>
            <select
              v-model="form.phai"
              class="form-select"
              :class="{ 'is-invalid': fieldErrors.phai }"
              :disabled="loading"
            >
              <option v-for="opt in PHAI_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
            <div v-if="fieldErrors.phai" class="invalid-feedback">
              {{ fieldErrors.phai }}
            </div>
          </div>

          <div class="col-12">
            <label class="form-label">Địa chỉ</label>
            <input
              v-model="form.diaChi"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': fieldErrors.diaChi }"
              placeholder="VD: Quận Ninh Kiều, TP. Cần Thơ"
              :disabled="loading"
            />
            <div v-if="fieldErrors.diaChi" class="invalid-feedback">
              {{ fieldErrors.diaChi }}
            </div>
          </div>
        </div>

        <button type="submit" class="btn btn-primary w-100 py-2 mt-4" :disabled="loading">
          <i class="fas me-1" :class="loading ? 'fa-spinner fa-spin' : 'fa-user-plus'"></i>
          {{ loading ? 'Đang đăng ký...' : 'Đăng ký tài khoản' }}
        </button>
      </form>

      <div class="text-center mt-3 pt-3 border-top small">
        <span class="text-muted">Đã có tài khoản? </span>
        <RouterLink to="/login" class="fw-semibold text-decoration-none">
          Đăng nhập tại đây
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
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
