<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { readerApi } from '@/api/reader.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import { PHAI_OPTIONS } from '@/utils/constants'
import { formatCurrency } from '@/utils/format'

const toastStore = useToastStore()

const readers = ref([])
const loading = ref(false)

const filters = reactive({
  tuKhoa: '',
  trangThaiQuyenMuon: '',
  trangThaiHoSo: '',
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Modal Tạo / Sửa Độc giả
const formModal = reactive({
  show: false,
  mode: 'create', // 'create' | 'edit'
  editingId: null,
  saving: false,
  errorMessage: '',
})

const form = reactive({
  tenDangNhap: '',
  matKhau: '',
  maDocGia: '',
  hoLot: '',
  ten: '',
  ngaySinh: '',
  phai: 'NAM',
  dienThoai: '',
  email: '',
  diaChi: '',
})

const fieldErrors = reactive({})

// ConfirmModal cho 4 thao tác trạng thái & xóa
const confirmModal = reactive({
  show: false,
  action: '', // 'borrowing' | 'account' | 'profile' | 'delete'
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
  Boolean(filters.tuKhoa.trim() || filters.trangThaiQuyenMuon || filters.trangThaiHoSo)
)

function toDateInput(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function getFullName(r) {
  return `${r.hoLot || ''} ${r.ten || ''}`.trim()
}

function hasObligations(r) {
  return (r.soSachDangMuon ?? 0) > 0 || (r.tongTienPhatChuaTra ?? 0) > 0
}

async function loadReaders() {
  loading.value = true
  try {
    const res = await readerApi.getList({
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      trangThaiQuyenMuon: filters.trangThaiQuyenMuon,
      trangThaiHoSo: filters.trangThaiHoSo,
    })
    readers.value = res.data?.danhSach || []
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
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách độc giả.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadReaders()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.trangThaiQuyenMuon = ''
  filters.trangThaiHoSo = ''
  filters.page = 1
  loadReaders()
}

function handlePageChange(newPage) {
  filters.page = newPage
  loadReaders()
}

function clearFormErrors() {
  formModal.errorMessage = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function openCreateModal() {
  clearFormErrors()
  formModal.mode = 'create'
  formModal.editingId = null
  form.tenDangNhap = ''
  form.matKhau = ''
  form.maDocGia = ''
  form.hoLot = ''
  form.ten = ''
  form.ngaySinh = ''
  form.phai = 'NAM'
  form.dienThoai = ''
  form.email = ''
  form.diaChi = ''
  formModal.show = true
}

function openEditModal(reader) {
  clearFormErrors()
  formModal.mode = 'edit'
  formModal.editingId = reader._id
  form.tenDangNhap = reader.taiKhoanId?.tenDangNhap || ''
  form.matKhau = ''
  form.maDocGia = reader.maDocGia || ''
  form.hoLot = reader.hoLot || ''
  form.ten = reader.ten || ''
  form.ngaySinh = toDateInput(reader.ngaySinh)
  form.phai = reader.phai || 'NAM'
  form.dienThoai = reader.dienThoai || ''
  form.email = reader.taiKhoanId?.email || ''
  form.diaChi = reader.diaChi || ''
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
  if (!valid) return

  formModal.saving = true
  try {
    const payload = {
      hoLot: form.hoLot.trim(),
      ten: form.ten.trim(),
      phai: form.phai,
      dienThoai: form.dienThoai.trim(),
      diaChi: form.diaChi.trim(),
    }
    if (form.maDocGia.trim()) payload.maDocGia = form.maDocGia.trim()
    if (form.email.trim()) payload.email = form.email.trim()
    if (form.ngaySinh) payload.ngaySinh = form.ngaySinh

    if (formModal.mode === 'create') {
      payload.tenDangNhap = form.tenDangNhap.trim()
      payload.matKhau = form.matKhau
      await readerApi.create(payload)
      toastStore.success('Tạo tài khoản và hồ sơ độc giả thành công!')
    } else {
      await readerApi.update(formModal.editingId, payload)
      toastStore.success('Cập nhật hồ sơ độc giả thành công!')
    }

    formModal.show = false
    loadReaders()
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

// 1. Hạn chế / Mở quyền mượn (BR-04)
function openBorrowingModal(reader) {
  const isRestricting = reader.trangThaiQuyenMuon === 'DUOC_MUON'
  confirmModal.action = 'borrowing'
  confirmModal.target = reader
  confirmModal.title = isRestricting ? 'Hạn chế quyền mượn sách' : 'Mở lại quyền mượn sách'
  confirmModal.message = isRestricting
    ? `Chuyển độc giả "${getFullName(reader)}" (${reader.maDocGia}) sang Bị hạn chế mượn? Độc giả vẫn đăng nhập tra cứu được nhưng không thể lập phiếu mượn mới (BR-04).`
    : `Mở lại quyền mượn sách cho độc giả "${getFullName(reader)}" (${reader.maDocGia})?`
  confirmModal.confirmText = isRestricting ? 'Hạn chế mượn' : 'Mở quyền mượn'
  confirmModal.confirmVariant = isRestricting ? 'warning' : 'success'
  confirmModal.requireReason = isRestricting
  confirmModal.reasonLabel = 'Lý do hạn chế quyền mượn'
  confirmModal.reasonPlaceholder = 'VD: Quá hạn trả sách nhiều lần hoặc chưa thanh toán phạt...'
  confirmModal.show = true
}

// 2. Khóa / Mở khóa tài khoản đăng nhập (BR-03)
function openAccountModal(reader) {
  const isLocking = reader.taiKhoanId?.trangThai === 'HOAT_DONG'
  if (!isLocking && reader.trangThaiHoSo === 'NGUNG_HOAT_DONG') return
  confirmModal.action = 'account'
  confirmModal.target = reader
  confirmModal.title = isLocking ? 'Khóa tài khoản đăng nhập' : 'Mở khóa tài khoản đăng nhập'
  confirmModal.message = isLocking
    ? `Khóa tài khoản "${reader.taiKhoanId?.tenDangNhap}" của độc giả "${getFullName(reader)}"? Độc giả sẽ bị chặn đăng nhập hoàn toàn (BR-03).`
    : `Mở khóa tài khoản "${reader.taiKhoanId?.tenDangNhap}" để độc giả đăng nhập lại?`
  confirmModal.confirmText = isLocking ? 'Khóa tài khoản' : 'Mở khóa'
  confirmModal.confirmVariant = isLocking ? 'danger' : 'success'
  confirmModal.requireReason = isLocking
  confirmModal.reasonLabel = 'Lý do khóa tài khoản'
  confirmModal.reasonPlaceholder = 'VD: Vi phạm nội quy thư viện...'
  confirmModal.show = true
}

// 3. Ngừng / Kích hoạt lại hồ sơ (BR-11)
function openProfileStatusModal(reader) {
  const isDisabling = reader.trangThaiHoSo === 'HOAT_DONG'
  if (isDisabling && hasObligations(reader)) return
  confirmModal.action = 'profile'
  confirmModal.target = reader
  confirmModal.title = isDisabling ? 'Ngừng hoạt động hồ sơ Độc giả' : 'Kích hoạt lại hồ sơ Độc giả'
  confirmModal.message = isDisabling
    ? `Chuyển hồ sơ "${getFullName(reader)}" (${reader.maDocGia}) sang Ngừng hoạt động? Tài khoản đăng nhập liên kết cũng sẽ tự động bị khóa.`
    : `Kích hoạt lại hồ sơ "${getFullName(reader)}" (${reader.maDocGia})?`
  confirmModal.confirmText = isDisabling ? 'Ngừng hoạt động' : 'Kích hoạt lại'
  confirmModal.confirmVariant = isDisabling ? 'secondary' : 'success'
  confirmModal.requireReason = isDisabling
  confirmModal.reasonLabel = 'Lý do ngừng hoạt động hồ sơ'
  confirmModal.reasonPlaceholder = 'VD: Sinh viên đã tốt nghiệp / thôi học...'
  confirmModal.show = true
}

// 4. Xóa vật lý (BR-11)
function openDeleteModal(reader) {
  if (hasObligations(reader)) return
  confirmModal.action = 'delete'
  confirmModal.target = reader
  confirmModal.title = 'Xóa hồ sơ Độc giả'
  confirmModal.message = `Bạn có chắc muốn xóa vĩnh viễn độc giả "${getFullName(reader)}" (${reader.maDocGia}) và tài khoản liên kết? Hệ thống sẽ từ chối nếu độc giả đã từng có lịch sử mượn/phạt.`
  confirmModal.confirmText = 'Xóa vĩnh viễn'
  confirmModal.confirmVariant = 'danger'
  confirmModal.requireReason = false
  confirmModal.show = true
}

async function handleConfirmAction(reason) {
  const reader = confirmModal.target
  if (!reader) return
  confirmModal.loading = true
  try {
    if (confirmModal.action === 'borrowing') {
      const nextStatus = reader.trangThaiQuyenMuon === 'DUOC_MUON' ? 'BI_HAN_CHE' : 'DUOC_MUON'
      const payload = { trangThaiQuyenMuon: nextStatus }
      if (reason) payload.lyDoHanCheMuon = reason
      await readerApi.updateBorrowingStatus(reader._id, payload)
      toastStore.success(
        nextStatus === 'BI_HAN_CHE'
          ? 'Đã hạn chế quyền mượn của độc giả.'
          : 'Đã mở lại quyền mượn cho độc giả.'
      )
    } else if (confirmModal.action === 'account') {
      const nextStatus = reader.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'BI_KHOA' : 'HOAT_DONG'
      const payload = { trangThai: nextStatus }
      if (reason) payload.lyDoKhoa = reason
      await readerApi.updateAccountStatus(reader._id, payload)
      toastStore.success(
        nextStatus === 'BI_KHOA'
          ? 'Đã khóa tài khoản đăng nhập của độc giả.'
          : 'Đã mở khóa tài khoản đăng nhập của độc giả.'
      )
    } else if (confirmModal.action === 'profile') {
      const nextStatus = reader.trangThaiHoSo === 'HOAT_DONG' ? 'NGUNG_HOAT_DONG' : 'HOAT_DONG'
      const payload = { trangThaiHoSo: nextStatus }
      if (reason) payload.lyDo = reason
      await readerApi.updateProfileStatus(reader._id, payload)
      toastStore.success(
        nextStatus === 'NGUNG_HOAT_DONG'
          ? 'Đã ngừng hoạt động hồ sơ độc giả.'
          : 'Đã kích hoạt lại hồ sơ độc giả.'
      )
    } else if (confirmModal.action === 'delete') {
      await readerApi.remove(reader._id)
      toastStore.success('Đã xóa hồ sơ độc giả thành công.')
    }
    confirmModal.show = false
    loadReaders()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Thao tác thất bại.')
  } finally {
    confirmModal.loading = false
  }
}

onMounted(loadReaders)
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Toolbar -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo mã ĐG, họ tên, SĐT..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select
        v-model="filters.trangThaiQuyenMuon"
        class="form-select filter-select"
        @change="handleSearch"
      >
        <option value="">Tất cả quyền mượn</option>
        <option value="DUOC_MUON">Được phép mượn</option>
        <option value="BI_HAN_CHE">Bị hạn chế mượn</option>
      </select>

      <select
        v-model="filters.trangThaiHoSo"
        class="form-select filter-select"
        @change="handleSearch"
      >
        <option value="">Tất cả hồ sơ</option>
        <option value="HOAT_DONG">Đang hoạt động</option>
        <option value="NGUNG_HOAT_DONG">Ngừng hoạt động</option>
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
        @click="loadReaders"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>

      <button type="button" class="btn btn-primary ms-auto" @click="openCreateModal">
        <i class="fas fa-user-plus me-1"></i>Tạo độc giả
      </button>
    </div>

    <!-- Bảng Độc giả -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 50px">STT</th>
            <th style="width: 92px">Mã ĐG</th>
            <th>Họ tên & Liên hệ</th>
            <th>Tài khoản</th>
            <th class="text-center" style="width: 145px">Mượn / Nợ phạt</th>
            <th class="text-center" style="width: 135px">Quyền mượn</th>
            <th class="text-center" style="width: 125px">Hồ sơ</th>
            <th class="text-center" style="width: 185px">Tác vụ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && readers.length === 0">
            <td colspan="8" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải dữ liệu...
            </td>
          </tr>

          <tr v-else-if="readers.length === 0">
            <td colspan="8" class="text-center py-5 text-muted">
              <i class="fas fa-users fa-2x opacity-50 d-block mb-2"></i>
              Không tìm thấy độc giả nào phù hợp.
            </td>
          </tr>

          <tr v-for="(r, idx) in readers" :key="r._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="fw-semibold tabular-nums">{{ r.maDocGia }}</td>
            <td>
              <div class="fw-semibold text-primary">{{ getFullName(r) }}</div>
              <small class="text-muted tabular-nums">
                <i class="fas fa-phone me-1"></i>{{ r.dienThoai || '—' }}
              </small>
            </td>
            <td>
              <div class="fw-medium">{{ r.taiKhoanId?.tenDangNhap || '—' }}</div>
              <StatusBadge
                v-if="r.taiKhoanId?.trangThai"
                type="taiKhoan"
                :value="r.taiKhoanId.trangThai"
              />
            </td>
            <td class="text-center tabular-nums small">
              <div>
                Đang mượn: <strong class="text-primary">{{ r.soSachDangMuon || 0 }}</strong>
              </div>
              <div>
                Nợ phạt:
                <strong :class="(r.tongTienPhatChuaTra || 0) > 0 ? 'text-danger' : 'text-success'">
                  {{ formatCurrency(r.tongTienPhatChuaTra) }}
                </strong>
              </div>
            </td>
            <td class="text-center">
              <StatusBadge type="quyenMuon" :value="r.trangThaiQuyenMuon" />
              <div
                v-if="r.trangThaiQuyenMuon === 'BI_HAN_CHE' && r.lyDoHanCheMuon"
                class="small text-muted text-truncate mx-auto mt-1"
                style="max-width: 130px"
                :title="r.lyDoHanCheMuon"
              >
                {{ r.lyDoHanCheMuon }}
              </div>
            </td>
            <td class="text-center">
              <StatusBadge type="hoSo" :value="r.trangThaiHoSo" />
            </td>
            <td class="text-center">
              <div class="d-inline-flex gap-1">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-warning"
                  title="Sửa hồ sơ độc giả"
                  @click="openEditModal(r)"
                >
                  <i class="fas fa-pen-to-square"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="r.trangThaiQuyenMuon === 'DUOC_MUON' ? 'btn-warning' : 'btn-success'"
                  :title="
                    r.trangThaiQuyenMuon === 'DUOC_MUON'
                      ? 'Hạn chế quyền mượn (BR-04)'
                      : 'Mở lại quyền mượn'
                  "
                  @click="openBorrowingModal(r)"
                >
                  <i
                    class="fas"
                    :class="r.trangThaiQuyenMuon === 'DUOC_MUON' ? 'fa-hand' : 'fa-book-open'"
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="r.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'btn-danger' : 'btn-success'"
                  :disabled="
                    r.taiKhoanId?.trangThai !== 'HOAT_DONG' && r.trangThaiHoSo === 'NGUNG_HOAT_DONG'
                  "
                  :title="
                    r.taiKhoanId?.trangThai === 'HOAT_DONG'
                      ? 'Khóa tài khoản đăng nhập (BR-03)'
                      : r.trangThaiHoSo === 'NGUNG_HOAT_DONG'
                        ? 'Cần kích hoạt lại hồ sơ trước khi mở khóa tài khoản'
                        : 'Mở khóa tài khoản đăng nhập'
                  "
                  @click="openAccountModal(r)"
                >
                  <i
                    class="fas"
                    :class="r.taiKhoanId?.trangThai === 'HOAT_DONG' ? 'fa-lock' : 'fa-lock-open'"
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="r.trangThaiHoSo === 'HOAT_DONG' ? 'btn-secondary' : 'btn-success'"
                  :disabled="r.trangThaiHoSo === 'HOAT_DONG' && hasObligations(r)"
                  :title="
                    r.trangThaiHoSo === 'HOAT_DONG'
                      ? hasObligations(r)
                        ? 'Không thể ngừng hồ sơ khi còn sách đang mượn hoặc còn nợ phạt'
                        : 'Ngừng hoạt động hồ sơ'
                      : 'Kích hoạt lại hồ sơ'
                  "
                  @click="openProfileStatusModal(r)"
                >
                  <i
                    class="fas"
                    :class="r.trangThaiHoSo === 'HOAT_DONG' ? 'fa-user-slash' : 'fa-user-check'"
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-danger"
                  :disabled="hasObligations(r)"
                  :title="
                    hasObligations(r)
                      ? 'Không thể xóa độc giả còn sách đang mượn hoặc còn nợ phạt'
                      : 'Xóa độc giả'
                  "
                  @click="openDeleteModal(r)"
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

    <!-- Modal Tạo / Sửa Độc giả -->
    <Teleport to="body">
      <div v-if="formModal.show" class="modal-backdrop-custom" @click.self="closeFormModal">
        <div class="form-dialog form-dialog-lg modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-user text-primary me-2"></i>
              {{ formModal.mode === 'create' ? 'Tạo tài khoản & hồ sơ Độc giả' : 'Cập nhật hồ sơ Độc giả' }}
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
                  <label class="form-label">Mã độc giả</label>
                  <input
                    v-model="form.maDocGia"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.maDocGia }"
                    placeholder="Để trống tự sinh (DG...)"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.maDocGia" class="invalid-feedback">
                    {{ fieldErrors.maDocGia }}
                  </div>
                </div>

                <div class="col-md-4">
                  <label class="form-label">Họ lót <span class="text-danger">*</span></label>
                  <input
                    v-model="form.hoLot"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.hoLot }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.hoLot" class="invalid-feedback">
                    {{ fieldErrors.hoLot }}
                  </div>
                </div>

                <div class="col-md-4">
                  <label class="form-label">Tên <span class="text-danger">*</span></label>
                  <input
                    v-model="form.ten"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.ten }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.ten" class="invalid-feedback">{{ fieldErrors.ten }}</div>
                </div>

                <div class="col-md-4">
                  <label class="form-label">Số điện thoại <span class="text-danger">*</span></label>
                  <input
                    v-model="form.dienThoai"
                    type="tel"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.dienThoai }"
                    :disabled="formModal.saving"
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
                    :disabled="formModal.saving"
                  />
                </div>

                <div class="col-md-4">
                  <label class="form-label">Giới tính</label>
                  <select v-model="form.phai" class="form-select" :disabled="formModal.saving">
                    <option v-for="opt in PHAI_OPTIONS" :key="opt.value" :value="opt.value">
                      {{ opt.label }}
                    </option>
                  </select>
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

                <div class="col-md-6">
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
  width: 185px;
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
  max-width: 680px;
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
