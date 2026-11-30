<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { employeeApi } from '@/api/employee.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const authStore = useAuthStore()
const toastStore = useToastStore()

const employees = ref([])
const loading = ref(false)

const filters = reactive({
  tuKhoa: '',
  vaiTro: '',
  trangThaiLamViec: '',
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Modal Thêm / Sửa Nhân viên
const formModal = reactive({
  show: false,
  mode: 'create', // 'create' | 'edit'
  editingId: null,
  editingSelf: false,
  saving: false,
  errorMessage: '',
})

const form = reactive({
  tenDangNhap: '',
  matKhau: '',
  vaiTro: 'THU_THU',
  msnv: '',
  hoTenNV: '',
  chucVu: 'Thủ thư',
  soDienThoai: '',
  email: '',
  diaChi: '',
})

const fieldErrors = reactive({})

// ConfirmModal cho nghỉ việc / khóa tài khoản / xóa
const confirmModal = reactive({
  show: false,
  action: '', // 'work' | 'account' | 'delete'
  target: null,
  title: '',
  message: '',
  confirmText: 'Xác nhận',
  confirmVariant: 'danger',
  requireReason: false,
  reasonLabel: 'Lý do thực hiện',
  reasonPlaceholder: 'Nhập lý do chi tiết...',
  loading: false,
})

const hasActiveFilters = computed(() =>
  Boolean(filters.tuKhoa.trim() || filters.vaiTro || filters.trangThaiLamViec)
)

function isCurrentAdmin(emp) {
  return emp.taiKhoanId?._id === authStore.taiKhoan?._id
}

async function loadEmployees() {
  loading.value = true
  try {
    const res = await employeeApi.getList({
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      vaiTro: filters.vaiTro,
      trangThaiLamViec: filters.trangThaiLamViec,
    })
    employees.value = res.data?.danhSach || []
    Object.assign(
      pagination,
      res.data?.phanTrang || {
        page: 1,
        limit: filters.limit,
        totalItems: 0,
        totalPages: 1,
      }
    )
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách nhân viên.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadEmployees()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.vaiTro = ''
  filters.trangThaiLamViec = ''
  filters.page = 1
  loadEmployees()
}

function handlePageChange(newPage) {
  filters.page = newPage
  loadEmployees()
}

function clearFormErrors() {
  formModal.errorMessage = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function openCreateModal() {
  clearFormErrors()
  formModal.mode = 'create'
  formModal.editingId = null
  formModal.editingSelf = false
  form.tenDangNhap = ''
  form.matKhau = ''
  form.vaiTro = 'THU_THU'
  form.msnv = ''
  form.hoTenNV = ''
  form.chucVu = 'Thủ thư'
  form.soDienThoai = ''
  form.email = ''
  form.diaChi = ''
  formModal.show = true
}

function openEditModal(emp) {
  clearFormErrors()
  formModal.mode = 'edit'
  formModal.editingId = emp._id
  formModal.editingSelf = isCurrentAdmin(emp)
  form.tenDangNhap = emp.taiKhoanId?.tenDangNhap || ''
  form.matKhau = ''
  form.vaiTro = emp.taiKhoanId?.vaiTro || 'THU_THU'
  form.msnv = emp.msnv || ''
  form.hoTenNV = emp.hoTenNV || ''
  form.chucVu = emp.chucVu || ''
  form.soDienThoai = emp.soDienThoai || ''
  form.email = emp.taiKhoanId?.email || ''
  form.diaChi = emp.diaChi || ''
  formModal.show = true
}

function closeFormModal() {
  if (formModal.saving) return
  formModal.show = false
}

async function handleSubmitForm() {
  clearFormErrors()
  let valid = true

  if (formModal.mode === 'create') {
    if (!form.tenDangNhap.trim() || form.tenDangNhap.trim().length < 3) {
      fieldErrors.tenDangNhap = 'Tên đăng nhập tối thiểu 3 ký tự.'
      valid = false
    }
    if (!form.matKhau || form.matKhau.length < 6) {
      fieldErrors.matKhau = 'Mật khẩu tối thiểu 6 ký tự.'
      valid = false
    }
  }
  if (!form.hoTenNV.trim()) {
    fieldErrors.hoTenNV = 'Vui lòng nhập họ tên nhân viên.'
    valid = false
  }
  if (!/^\d{8,15}$/.test(form.soDienThoai.trim())) {
    fieldErrors.soDienThoai = 'Số điện thoại phải gồm 8–15 chữ số.'
    valid = false
  }
  if (!valid) return

  formModal.saving = true
  try {
    const payload = {
      hoTenNV: form.hoTenNV.trim(),
      chucVu: form.chucVu.trim(),
      soDienThoai: form.soDienThoai.trim(),
      diaChi: form.diaChi.trim(),
      vaiTro: form.vaiTro,
    }
    if (form.msnv.trim()) payload.msnv = form.msnv.trim()
    if (form.email.trim()) payload.email = form.email.trim()

    if (formModal.mode === 'create') {
      payload.tenDangNhap = form.tenDangNhap.trim()
      payload.matKhau = form.matKhau
      await employeeApi.create(payload)
      toastStore.success('Thêm nhân viên mới thành công!')
    } else {
      await employeeApi.update(formModal.editingId, payload)
      toastStore.success('Cập nhật thông tin nhân viên thành công!')
      if (formModal.editingSelf) {
        await authStore.fetchMe()
      }
    }

    formModal.show = false
    loadEmployees()
  } catch (err) {
    const resData = err.response?.data
    formModal.errorMessage = resData?.message || 'Thao tác thất bại.'
    if (Array.isArray(resData?.details)) {
      resData.details.forEach((d) => {
        if (d.field) fieldErrors[d.field] = d.message
      })
    }
  } finally {
    formModal.saving = false
  }
}

// Đổi trạng thái làm việc (DANG_LAM_VIEC <-> NGHI_VIEC)
function openWorkStatusModal(emp) {
  if (isCurrentAdmin(emp)) return
  const isLeaving = emp.trangThaiLamViec === 'DANG_LAM_VIEC'
  confirmModal.action = 'work'
  confirmModal.target = emp
  confirmModal.title = isLeaving ? 'Chuyển nhân viên sang Nghỉ việc' : 'Khôi phục trạng thái làm việc'
  confirmModal.message = isLeaving
    ? `Chuyển nhân viên "${emp.hoTenNV}" (${emp.msnv}) sang Nghỉ việc? Tài khoản đăng nhập liên kết sẽ TỰ ĐỘNG BỊ KHÓA (BR-11, BR-12).`
    : `Khôi phục trạng thái Đang làm việc cho "${emp.hoTenNV}" (${emp.msnv})? Tài khoản liên kết sẽ được mở khóa lại.`
  confirmModal.confirmText = isLeaving ? 'Chuyển nghỉ việc' : 'Đi làm lại'
  confirmModal.confirmVariant = isLeaving ? 'warning' : 'success'
  confirmModal.requireReason = isLeaving
  confirmModal.reasonLabel = 'Lý do thay đổi trạng thái làm việc'
  confirmModal.reasonPlaceholder = 'VD: Nhân viên nghỉ việc theo quyết định nhân sự...'
  confirmModal.show = true
}

// Khóa / Mở khóa tài khoản
function openAccountStatusModal(emp) {
  if (isCurrentAdmin(emp)) return
  const isLocking = emp.taiKhoanId?.trangThai === 'HOAT_DONG'
  if (!isLocking && emp.trangThaiLamViec === 'NGHI_VIEC') return
  confirmModal.action = 'account'
  confirmModal.target = emp
  confirmModal.title = isLocking ? 'Khóa tài khoản Nhân viên' : 'Mở khóa tài khoản Nhân viên'
  confirmModal.message = isLocking
    ? `Khóa tài khoản "${emp.taiKhoanId?.tenDangNhap}" của nhân viên "${emp.hoTenNV}"?`
    : `Mở khóa tài khoản "${emp.taiKhoanId?.tenDangNhap}" của nhân viên "${emp.hoTenNV}"?`
  confirmModal.confirmText = isLocking ? 'Khóa tài khoản' : 'Mở khóa'
  confirmModal.confirmVariant = isLocking ? 'danger' : 'success'
  confirmModal.requireReason = isLocking
  confirmModal.reasonLabel = 'Lý do khóa tài khoản'
  confirmModal.reasonPlaceholder = 'VD: Tạm khóa trong thời gian bàn giao công việc...'
  confirmModal.show = true
}

// Xóa nhân viên
function openDeleteModal(emp) {
  if (isCurrentAdmin(emp)) return
  confirmModal.action = 'delete'
  confirmModal.target = emp
  confirmModal.title = 'Xóa Nhân viên'
  confirmModal.message = `Bạn có chắc muốn xóa vĩnh viễn nhân viên "${emp.hoTenNV}" (${emp.msnv})? Nếu nhân viên đã từng xử lý giao dịch hoặc phát sinh nhật ký, hệ thống sẽ chặn xóa và yêu cầu chuyển Nghỉ việc.`
  confirmModal.confirmText = 'Xóa vĩnh viễn'
  confirmModal.confirmVariant = 'danger'
  confirmModal.requireReason = false
  confirmModal.show = true
}

async function handleConfirmAction(reason) {
  const emp = confirmModal.target
  if (!emp) return
  confirmModal.loading = true
  try {
    if (confirmModal.action === 'work') {
      const nextStatus = emp.trangThaiLamViec === 'DANG_LAM_VIEC' ? 'NGHI_VIEC' : 'DANG_LAM_VIEC'
      const payload = { trangThaiLamViec: nextStatus }
      if (reason) payload.lyDo = reason
      await employeeApi.updateWorkStatus(emp._id, payload)
      toastStore.success(
        nextStatus === 'NGHI_VIEC'
          ? 'Đã chuyển nhân viên sang Nghỉ việc và khóa tài khoản.'
          : 'Đã khôi phục trạng thái làm việc cho nhân viên.'
      )
    } else if (confirmModal.action === 'account') {
      const nextStatus = emp.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'BI_KHOA' : 'HOAT_DONG'
      const payload = { trangThai: nextStatus }
      if (reason) payload.lyDoKhoa = reason
      await employeeApi.updateAccountStatus(emp._id, payload)
      toastStore.success(
        nextStatus === 'BI_KHOA'
          ? 'Đã khóa tài khoản nhân viên.'
          : 'Đã mở khóa tài khoản nhân viên.'
      )
    } else if (confirmModal.action === 'delete') {
      await employeeApi.remove(emp._id)
      toastStore.success('Đã xóa nhân viên thành công.')
    }
    confirmModal.show = false
    loadEmployees()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Thao tác thất bại.')
  } finally {
    confirmModal.loading = false
  }
}

onMounted(loadEmployees)
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Toolbar -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo MSNV, họ tên, chức vụ, SĐT..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select v-model="filters.vaiTro" class="form-select filter-select" @change="handleSearch">
        <option value="">Tất cả vai trò</option>
        <option value="QUAN_TRI">Quản trị viên</option>
        <option value="THU_THU">Thủ thư</option>
      </select>

      <select
        v-model="filters.trangThaiLamViec"
        class="form-select filter-select"
        @change="handleSearch"
      >
        <option value="">Tất cả trạng thái</option>
        <option value="DANG_LAM_VIEC">Đang làm việc</option>
        <option value="NGHI_VIEC">Đã nghỉ việc</option>
      </select>

      <button
        v-if="hasActiveFilters"
        type="button"
        class="btn btn-sm btn-outline-secondary"
        @click="resetFilters"
      >
        <i class="fas fa-filter-circle-xmark me-1"></i>Đặt lại
      </button>

      <button
        type="button"
        class="btn btn-refresh"
        title="Làm mới danh sách"
        :disabled="loading"
        @click="loadEmployees"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>

      <button type="button" class="btn btn-primary ms-auto" @click="openCreateModal">
        <i class="fas fa-user-plus me-1"></i>Thêm nhân viên
      </button>
    </div>

    <!-- Bảng Nhân viên -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 50px">STT</th>
            <th style="width: 95px">MSNV</th>
            <th>Họ tên & Liên hệ</th>
            <th>Tài khoản & Vai trò</th>
            <th>Chức vụ</th>
            <th class="text-center" style="width: 135px">Làm việc</th>
            <th class="text-center" style="width: 135px">Tài khoản</th>
            <th class="text-center" style="width: 160px">Tác vụ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && employees.length === 0">
            <td colspan="8" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải dữ liệu...
            </td>
          </tr>

          <tr v-else-if="employees.length === 0">
            <td colspan="8" class="text-center py-5 text-muted">
              <i class="fas fa-user-shield fa-2x opacity-50 d-block mb-2"></i>
              Không tìm thấy nhân viên nào phù hợp.
            </td>
          </tr>

          <tr v-for="(emp, idx) in employees" :key="emp._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="fw-semibold tabular-nums">{{ emp.msnv }}</td>
            <td>
              <div class="fw-semibold text-primary">
                {{ emp.hoTenNV }}
                <span v-if="isCurrentAdmin(emp)" class="badge bg-light text-primary border ms-1">
                  Bạn
                </span>
              </div>
              <small class="text-muted tabular-nums">
                <i class="fas fa-phone me-1"></i>{{ emp.soDienThoai || '—' }}
              </small>
            </td>
            <td>
              <div class="fw-medium">{{ emp.taiKhoanId?.tenDangNhap || '—' }}</div>
              <StatusBadge
                v-if="emp.taiKhoanId?.vaiTro"
                type="vaiTro"
                :value="emp.taiKhoanId.vaiTro"
              />
            </td>
            <td>{{ emp.chucVu || '—' }}</td>
            <td class="text-center">
              <StatusBadge type="lamViec" :value="emp.trangThaiLamViec" />
            </td>
            <td class="text-center">
              <StatusBadge
                v-if="emp.taiKhoanId?.trangThai"
                type="taiKhoan"
                :value="emp.taiKhoanId.trangThai"
              />
            </td>
            <td class="text-center">
              <div class="d-inline-flex gap-1">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-warning"
                  title="Sửa thông tin nhân viên"
                  @click="openEditModal(emp)"
                >
                  <i class="fas fa-pen-to-square"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="emp.trangThaiLamViec === 'DANG_LAM_VIEC' ? 'btn-secondary' : 'btn-success'"
                  :disabled="isCurrentAdmin(emp)"
                  :title="
                    isCurrentAdmin(emp)
                      ? 'Không thể tự thao tác trên tài khoản đang đăng nhập'
                      : emp.trangThaiLamViec === 'DANG_LAM_VIEC'
                        ? 'Chuyển nghỉ việc (tự khóa TK)'
                        : 'Khôi phục trạng thái làm việc'
                  "
                  @click="openWorkStatusModal(emp)"
                >
                  <i
                    class="fas"
                    :class="
                      emp.trangThaiLamViec === 'DANG_LAM_VIEC' ? 'fa-user-minus' : 'fa-user-check'
                    "
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="emp.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'btn-danger' : 'btn-success'"
                  :disabled="
                    isCurrentAdmin(emp) ||
                    (emp.taiKhoanId?.trangThai !== 'HOAT_DONG' &&
                      emp.trangThaiLamViec === 'NGHI_VIEC')
                  "
                  :title="
                    isCurrentAdmin(emp)
                      ? 'Không thể tự khóa tài khoản đang đăng nhập'
                      : emp.taiKhoanId?.trangThai === 'HOAT_DONG'
                        ? 'Khóa tài khoản đăng nhập'
                        : emp.trangThaiLamViec === 'NGHI_VIEC'
                          ? 'Cần khôi phục trạng thái làm việc trước khi mở khóa'
                          : 'Mở khóa tài khoản'
                  "
                  @click="openAccountStatusModal(emp)"
                >
                  <i
                    class="fas"
                    :class="emp.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'fa-lock' : 'fa-lock-open'"
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-danger"
                  :disabled="isCurrentAdmin(emp)"
                  :title="
                    isCurrentAdmin(emp)
                      ? 'Không thể tự xóa tài khoản đang đăng nhập'
                      : 'Xóa nhân viên'
                  "
                  @click="openDeleteModal(emp)"
                >
                  <i class="fas fa-xmark"></i>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <PaginationBar
      :page="pagination.page"
      :limit="pagination.limit"
      :total-items="pagination.totalItems"
      :total-pages="pagination.totalPages"
      @change-page="handlePageChange"
    />

    <!-- Modal Thêm / Sửa Nhân viên -->
    <Teleport to="body">
      <div v-if="formModal.show" class="modal-backdrop-custom" @click.self="closeFormModal">
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-user-shield text-primary me-2"></i>
              {{ formModal.mode === 'create' ? 'Thêm Nhân viên mới' : 'Cập nhật thông tin Nhân viên' }}
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              :disabled="formModal.saving"
              @click="closeFormModal"
            ></button>
          </div>

          <form @submit.prevent="handleSubmitForm" novalidate>
            <div class="dialog-body">
              <div
                v-if="formModal.errorMessage"
                class="alert alert-danger py-2 px-3 small"
                role="alert"
              >
                <i class="fas fa-circle-exclamation me-1"></i>{{ formModal.errorMessage }}
              </div>

              <div class="row g-3">
                <template v-if="formModal.mode === 'create'">
                  <div class="col-md-6">
                    <label class="form-label">
                      Tên đăng nhập <span class="text-danger">*</span>
                    </label>
                    <input
                      v-model="form.tenDangNhap"
                      type="text"
                      class="form-control"
                      :class="{ 'is-invalid': fieldErrors.tenDangNhap }"
                      placeholder="Nhập tên đăng nhập"
                      :disabled="formModal.saving"
                    />
                    <div v-if="fieldErrors.tenDangNhap" class="invalid-feedback">
                      {{ fieldErrors.tenDangNhap }}
                    </div>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label">Mật khẩu <span class="text-danger">*</span></label>
                    <input
                      v-model="form.matKhau"
                      type="password"
                      class="form-control"
                      :class="{ 'is-invalid': fieldErrors.matKhau }"
                      placeholder="Tối thiểu 6 ký tự"
                      :disabled="formModal.saving"
                    />
                    <div v-if="fieldErrors.matKhau" class="invalid-feedback">
                      {{ fieldErrors.matKhau }}
                    </div>
                  </div>
                </template>

                <div class="col-md-4">
                  <label class="form-label">Mã nhân viên (MSNV)</label>
                  <input
                    v-model="form.msnv"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.msnv }"
                    placeholder="Để trống tự sinh (NV...)"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.msnv" class="invalid-feedback">
                    {{ fieldErrors.msnv }}
                  </div>
                </div>

                <div class="col-md-8">
                  <label class="form-label">
                    Họ tên nhân viên <span class="text-danger">*</span>
                  </label>
                  <input
                    v-model="form.hoTenNV"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.hoTenNV }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.hoTenNV" class="invalid-feedback">
                    {{ fieldErrors.hoTenNV }}
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label">Vai trò</label>
                  <select
                    v-model="form.vaiTro"
                    class="form-select"
                    :disabled="formModal.saving || formModal.editingSelf"
                  >
                    <option value="THU_THU">Thủ thư</option>
                    <option value="QUAN_TRI">Quản trị viên</option>
                  </select>
                  <div v-if="formModal.editingSelf" class="form-text text-muted">
                    Không thể tự thay đổi vai trò của tài khoản đang đăng nhập.
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label">Chức vụ</label>
                  <input
                    v-model="form.chucVu"
                    type="text"
                    class="form-control"
                    placeholder="VD: Thủ thư, Quản trị viên"
                    :disabled="formModal.saving"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">Số điện thoại <span class="text-danger">*</span></label>
                  <input
                    v-model="form.soDienThoai"
                    type="tel"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.soDienThoai }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.soDienThoai" class="invalid-feedback">
                    {{ fieldErrors.soDienThoai }}
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label">Email</label>
                  <input
                    v-model="form.email"
                    type="email"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.email }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.email" class="invalid-feedback">
                    {{ fieldErrors.email }}
                  </div>
                </div>

                <div class="col-12">
                  <label class="form-label">Địa chỉ</label>
                  <input
                    v-model="form.diaChi"
                    type="text"
                    class="form-control"
                    :disabled="formModal.saving"
                  />
                </div>
              </div>
            </div>

            <div class="dialog-footer d-flex justify-content-end gap-2">
              <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="formModal.saving"
                @click="closeFormModal"
              >
                Hủy bỏ
              </button>
              <button type="submit" class="btn btn-primary" :disabled="formModal.saving">
                <i
                  class="fas me-1"
                  :class="formModal.saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"
                ></i>
                {{ formModal.saving ? 'Đang lưu...' : 'Lưu thông tin' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Confirm Modal -->
    <ConfirmModal
      :show="confirmModal.show"
      :title="confirmModal.title"
      :message="confirmModal.message"
      :confirm-text="confirmModal.confirmText"
      :confirm-variant="confirmModal.confirmVariant"
      :require-reason="confirmModal.requireReason"
      :reason-label="confirmModal.reasonLabel"
      :reason-placeholder="confirmModal.reasonPlaceholder"
      :loading="confirmModal.loading"
      @confirm="handleConfirmAction"
      @cancel="confirmModal.show = false"
    />
  </div>
</template>

<style scoped>
.filter-select {
  width: 175px;
}

.modal-backdrop-custom {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 1080;
}

.form-dialog {
  background: #ffffff;
  border-radius: 6px;
  width: 100%;
  max-width: 660px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}

.dialog-header {
  padding: 14px 18px;
  background: #f8f9fa;
  border-bottom: 1px solid var(--border-color);
}

.dialog-body {
  padding: 18px;
}

.dialog-footer {
  padding: 12px 18px;
  background: #f8f9fa;
  border-top: 1px solid var(--border-color);
}
</style>
