<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { readerApi } from '@/api/reader.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import StatusBadge from '@/components/StatusBadge.vue'
import { PHAI_OPTIONS } from '@/utils/constants'
import { formatCurrency, getInitials } from '@/utils/format'

const authStore = useAuthStore()
const toastStore = useToastStore()

const loading = ref(false)
const saving = ref(false)
const profile = ref(null)
const errorMessage = ref('')
const fieldErrors = reactive({})

const form = reactive({
  hoLot: '',
  ten: '',
  ngaySinh: '',
  phai: 'NAM',
  dienThoai: '',
  email: '',
  diaChi: '',
})

const initialSnapshot = ref('')

function toDateInput(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function fillForm(data) {
  form.hoLot = data?.hoLot || ''
  form.ten = data?.ten || ''
  form.ngaySinh = toDateInput(data?.ngaySinh)
  form.phai = data?.phai || 'NAM'
  form.dienThoai = data?.dienThoai || ''
  form.email = data?.taiKhoanId?.email || ''
  form.diaChi = data?.diaChi || ''
  initialSnapshot.value = JSON.stringify(form)
}

const isDirty = computed(() => JSON.stringify(form) !== initialSnapshot.value)

const fullName = computed(() => {
  if (!profile.value) return authStore.displayName
  return `${profile.value.hoLot || ''} ${profile.value.ten || ''}`.trim()
})

async function loadProfile() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await readerApi.getMe()
    profile.value = res.data
    fillForm(res.data)
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải hồ sơ cá nhân.')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  if (profile.value) {
    fillForm(profile.value)
    Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
    errorMessage.value = ''
  }
}

async function handleSave() {
  errorMessage.value = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])

  if (!form.hoLot.trim() || !form.ten.trim()) {
    errorMessage.value = 'Họ lót và tên không được để trống.'
    return
  }

  saving.value = true
  try {
    const payload = {
      hoLot: form.hoLot.trim(),
      ten: form.ten.trim(),
      phai: form.phai,
      dienThoai: form.dienThoai.trim(),
      diaChi: form.diaChi.trim(),
      email: form.email.trim(),
    }
    if (form.ngaySinh) {
      payload.ngaySinh = form.ngaySinh
    }

    const res = await readerApi.updateMe(payload)
    profile.value = res.data
    fillForm(res.data)
    await authStore.fetchMe()
    toastStore.success('Cập nhật hồ sơ cá nhân thành công!')
  } catch (err) {
    const resData = err.response?.data
    errorMessage.value = resData?.message || 'Cập nhật hồ sơ thất bại.'
    if (Array.isArray(resData?.details)) {
      resData.details.forEach((d) => {
        if (d.field) fieldErrors[d.field] = d.message
      })
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <div>
    <h1 class="h4 fw-bold mb-3">
      <i class="fas fa-id-card text-primary me-2"></i>Hồ sơ cá nhân
    </h1>

    <div v-if="loading && !profile" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tải hồ sơ...</div>
    </div>

    <div v-else-if="profile" class="row g-4">
      <!-- Cột trái: Thông tin cố định (Chỉ đọc) -->
      <div class="col-lg-4">
        <div class="admin-card p-4 text-center h-100">
          <div class="profile-avatar mx-auto mb-3">{{ getInitials(fullName) }}</div>
          <h2 class="h5 fw-bold mb-1">{{ fullName }}</h2>
          <div class="text-muted small mb-2">
            Mã độc giả: <strong class="text-dark tabular-nums">{{ profile.maDocGia }}</strong>
          </div>
          <div class="mb-3">
            <StatusBadge type="quyenMuon" :value="profile.trangThaiQuyenMuon" />
          </div>

          <div class="text-start border-top pt-3 small">
            <div class="d-flex justify-content-between py-1">
              <span class="text-muted">Tên đăng nhập</span>
              <span class="fw-medium">{{ profile.taiKhoanId?.tenDangNhap || '—' }}</span>
            </div>
            <div class="d-flex justify-content-between py-1">
              <span class="text-muted">Sách đang mượn</span>
              <span class="fw-semibold text-primary tabular-nums">
                {{ profile.soSachDangMuon || 0 }} quyển
              </span>
            </div>
            <div class="d-flex justify-content-between py-1">
              <span class="text-muted">Nợ phạt hiện tại</span>
              <span
                class="fw-semibold tabular-nums"
                :class="profile.tongTienPhatChuaTra > 0 ? 'text-danger' : 'text-success'"
              >
                {{ formatCurrency(profile.tongTienPhatChuaTra) }}
              </span>
            </div>
          </div>

          <div class="mt-4">
            <RouterLink to="/change-password" class="btn btn-sm btn-outline-primary w-100">
              <i class="fas fa-key me-1"></i>Đổi mật khẩu
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Cột phải: Form chỉnh sửa thông tin liên hệ -->
      <div class="col-lg-8">
        <div class="admin-card p-4">
          <h2 class="h6 fw-bold mb-3 pb-2 border-bottom">Chỉnh sửa thông tin cá nhân</h2>

          <div v-if="errorMessage" class="alert alert-danger py-2 px-3 small" role="alert">
            <i class="fas fa-circle-exclamation me-1"></i>{{ errorMessage }}
          </div>

          <form @submit.prevent="handleSave" novalidate>
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Họ lót <span class="text-danger">*</span></label>
                <input
                  v-model="form.hoLot"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.hoLot }"
                  :disabled="saving"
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
                  :disabled="saving"
                />
                <div v-if="fieldErrors.ten" class="invalid-feedback">{{ fieldErrors.ten }}</div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Số điện thoại <span class="text-danger">*</span></label>
                <input
                  v-model="form.dienThoai"
                  type="tel"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.dienThoai }"
                  :disabled="saving"
                />
                <div v-if="fieldErrors.dienThoai" class="invalid-feedback">
                  {{ fieldErrors.dienThoai }}
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Email</label>
                <input
                  v-model="form.email"
                  type="email"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.email }"
                  :disabled="saving"
                />
                <div v-if="fieldErrors.email" class="invalid-feedback">
                  {{ fieldErrors.email }}
                </div>
              </div>

              <div class="col-md-6">
                <label class="form-label">Ngày sinh</label>
                <input
                  v-model="form.ngaySinh"
                  type="date"
                  class="form-control"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Giới tính</label>
                <select v-model="form.phai" class="form-select" :disabled="saving">
                  <option v-for="opt in PHAI_OPTIONS" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </div>

              <div class="col-12">
                <label class="form-label">Địa chỉ</label>
                <input
                  v-model="form.diaChi"
                  type="text"
                  class="form-control"
                  :disabled="saving"
                />
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="!isDirty || saving"
                @click="resetForm"
              >
                <i class="fas fa-rotate-left me-1"></i>Hủy thay đổi
              </button>
              <button type="submit" class="btn btn-primary" :disabled="!isDirty || saving">
                <i class="fas me-1" :class="saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"></i>
                {{ saving ? 'Đang lưu...' : 'Lưu thay đổi' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.profile-avatar {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #ffffff;
  font-size: 26px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(60, 141, 188, 0.3);
}
</style>
