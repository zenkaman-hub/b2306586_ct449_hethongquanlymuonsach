<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { bookApi } from '@/api/book.api'
import { publisherApi } from '@/api/publisher.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import { formatCurrency } from '@/utils/format'

const toastStore = useToastStore()

const books = ref([])
const allPublishers = ref([])
const activePublishers = ref([])
const loading = ref(false)

const filters = reactive({
  tuKhoa: '',
  nhaXuatBanId: '',
  trangThaiLuuThong: '',
  chiConSan: false,
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Modal 1: Thêm / Sửa thông tin cơ bản sách (KHÔNG sửa tồn kho khi edit)
const formModal = reactive({
  show: false,
  mode: 'create', // 'create' | 'edit'
  editingId: null,
  saving: false,
  errorMessage: '',
})

const form = reactive({
  maSach: '',
  tenSach: '',
  nguonGocTacGia: '',
  nhaXuatBanId: '',
  namXuatBan: new Date().getFullYear(),
  donGia: 0,
  tongSoQuyen: 1,
  soQuyenHuHong: 0,
  trangThaiLuuThong: 'DANG_LUU_THONG',
})

const fieldErrors = reactive({})

// Modal 2: Điều chỉnh tồn kho thủ công (BR-12, bắt buộc lyDo)
const inventoryModal = reactive({
  show: false,
  book: null,
  tongSoQuyen: 0,
  soQuyenHuHong: 0,
  lyDo: '',
  saving: false,
  errorMessage: '',
})

// Modal 3: Đổi trạng thái lưu thông
const statusModal = reactive({
  show: false,
  book: null,
  trangThaiLuuThong: 'DANG_LUU_THONG',
  saving: false,
})

// Modal 4: Xác nhận xóa vật lý (BR-11)
const deleteModal = reactive({
  show: false,
  book: null,
  loading: false,
})

const hasActiveFilters = computed(() =>
  Boolean(
    filters.tuKhoa.trim() ||
      filters.nhaXuatBanId ||
      filters.trangThaiLuuThong ||
      filters.chiConSan
  )
)

const previewAvailable = computed(() => {
  if (!inventoryModal.book) return 0
  return (
    Number(inventoryModal.tongSoQuyen || 0) -
    Number(inventoryModal.book.soQuyenDangMuon || 0) -
    Number(inventoryModal.soQuyenHuHong || 0)
  )
})

const isInventoryValid = computed(
  () =>
    Number(inventoryModal.tongSoQuyen) >= 0 &&
    Number(inventoryModal.soQuyenHuHong) >= 0 &&
    previewAvailable.value >= 0
)

async function loadPublishers() {
  try {
    const [allRes, activeRes] = await Promise.all([
      publisherApi.getList({ limit: 100 }),
      publisherApi.getList({ trangThai: 'HOAT_DONG', limit: 100 }),
    ])
    allPublishers.value = allRes.data?.danhSach || []
    activePublishers.value = activeRes.data?.danhSach || []
  } catch {
    allPublishers.value = []
    activePublishers.value = []
  }
}

async function loadBooks() {
  loading.value = true
  try {
    const params = {
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      nhaXuatBanId: filters.nhaXuatBanId,
      trangThaiLuuThong: filters.trangThaiLuuThong,
    }
    if (filters.chiConSan) {
      params.conSachKhaDung = 'true'
    }

    const res = await bookApi.getList(params)
    books.value = res.data?.danhSach || []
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
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách đầu sách.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadBooks()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.nhaXuatBanId = ''
  filters.trangThaiLuuThong = ''
  filters.chiConSan = false
  filters.page = 1
  loadBooks()
}

function handlePageChange(newPage) {
  filters.page = newPage
  loadBooks()
}

function clearFormErrors() {
  formModal.errorMessage = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function openCreateModal() {
  clearFormErrors()
  formModal.mode = 'create'
  formModal.editingId = null
  form.maSach = ''
  form.tenSach = ''
  form.nguonGocTacGia = ''
  form.nhaXuatBanId = activePublishers.value[0]?._id || ''
  form.namXuatBan = new Date().getFullYear()
  form.donGia = 0
  form.tongSoQuyen = 1
  form.soQuyenHuHong = 0
  form.trangThaiLuuThong = 'DANG_LUU_THONG'
  formModal.show = true
}

function openEditModal(book) {
  clearFormErrors()
  formModal.mode = 'edit'
  formModal.editingId = book._id
  form.maSach = book.maSach || ''
  form.tenSach = book.tenSach || ''
  form.nguonGocTacGia = book.nguonGocTacGia || ''
  form.nhaXuatBanId = book.nhaXuatBanId?._id || book.nhaXuatBanId || ''
  form.namXuatBan = book.namXuatBan || new Date().getFullYear()
  form.donGia = Number(book.donGia || 0)
  form.trangThaiLuuThong = book.trangThaiLuuThong || 'DANG_LUU_THONG'
  formModal.show = true
}

function closeFormModal() {
  if (formModal.saving) return
  formModal.show = false
}

async function handleSubmitForm() {
  clearFormErrors()
  let valid = true

  if (!form.tenSach.trim()) {
    fieldErrors.tenSach = 'Vui lòng nhập tên sách.'
    valid = false
  }
  if (!form.nguonGocTacGia.trim()) {
    fieldErrors.nguonGocTacGia = 'Vui lòng nhập tác giả / nguồn gốc.'
    valid = false
  }
  if (!form.nhaXuatBanId) {
    fieldErrors.nhaXuatBanId = 'Vui lòng chọn nhà xuất bản.'
    valid = false
  }
  if (Number(form.donGia) < 0) {
    fieldErrors.donGia = 'Giá bìa không được âm.'
    valid = false
  }
  if (formModal.mode === 'create') {
    if (Number(form.tongSoQuyen) < 0) {
      fieldErrors.tongSoQuyen = 'Tổng số quyển không hợp lệ.'
      valid = false
    }
    if (Number(form.soQuyenHuHong) < 0 || Number(form.soQuyenHuHong) > Number(form.tongSoQuyen)) {
      fieldErrors.soQuyenHuHong = 'Số quyển hư hỏng không được vượt quá tổng số quyển.'
      valid = false
    }
  }
  if (!valid) return

  formModal.saving = true
  try {
    const payload = {
      tenSach: form.tenSach.trim(),
      nguonGocTacGia: form.nguonGocTacGia.trim(),
      nhaXuatBanId: form.nhaXuatBanId,
      namXuatBan: Number(form.namXuatBan),
      donGia: Number(form.donGia),
      trangThaiLuuThong: form.trangThaiLuuThong,
    }
    if (form.maSach.trim()) {
      payload.maSach = form.maSach.trim()
    }

    if (formModal.mode === 'create') {
      payload.tongSoQuyen = Number(form.tongSoQuyen)
      payload.soQuyenHuHong = Number(form.soQuyenHuHong || 0)
      await bookApi.create(payload)
      toastStore.success('Thêm đầu sách mới thành công!')
    } else {
      // Tuyệt đối không gửi các trường số lượng tồn kho vào PUT /api/books/:id
      await bookApi.update(formModal.editingId, payload)
      toastStore.success('Cập nhật thông tin đầu sách thành công!')
    }

    formModal.show = false
    loadBooks()
  } catch (err) {
    const resData = err.response?.data
    formModal.errorMessage = resData?.message || 'Thao tác thất bại. Vui lòng thử lại.'
    if (Array.isArray(resData?.details)) {
      resData.details.forEach((d) => {
        if (d.field) fieldErrors[d.field] = d.message
      })
    }
  } finally {
    formModal.saving = false
  }
}

// Điều chỉnh tồn kho (BR-12)
function openInventoryModal(book) {
  inventoryModal.book = book
  inventoryModal.tongSoQuyen = Number(book.tongSoQuyen || 0)
  inventoryModal.soQuyenHuHong = Number(book.soQuyenHuHong || 0)
  inventoryModal.lyDo = ''
  inventoryModal.errorMessage = ''
  inventoryModal.show = true
}

function closeInventoryModal() {
  if (inventoryModal.saving) return
  inventoryModal.show = false
}

async function handleSubmitInventory() {
  inventoryModal.errorMessage = ''
  if (!isInventoryValid.value) {
    inventoryModal.errorMessage =
      'Tổng số quyển mới phải lớn hơn hoặc bằng (Đang mượn + Hư hỏng).'
    return
  }
  if (!inventoryModal.lyDo.trim()) {
    inventoryModal.errorMessage = 'Vui lòng nhập lý do điều chỉnh tồn kho (bắt buộc ghi nhật ký).'
    return
  }

  inventoryModal.saving = true
  try {
    await bookApi.adjustInventory(inventoryModal.book._id, {
      tongSoQuyen: Number(inventoryModal.tongSoQuyen),
      soQuyenHuHong: Number(inventoryModal.soQuyenHuHong),
      lyDo: inventoryModal.lyDo.trim(),
    })
    toastStore.success('Điều chỉnh tồn kho thành công và đã ghi nhật ký hệ thống!')
    inventoryModal.show = false
    loadBooks()
  } catch (err) {
    inventoryModal.errorMessage =
      err.response?.data?.message || 'Không thể điều chỉnh tồn kho.'
  } finally {
    inventoryModal.saving = false
  }
}

// Đổi trạng thái lưu thông
function openStatusModal(book) {
  statusModal.book = book
  statusModal.trangThaiLuuThong = book.trangThaiLuuThong || 'DANG_LUU_THONG'
  statusModal.show = true
}

async function handleSubmitStatus() {
  if (!statusModal.book) return
  statusModal.saving = true
  try {
    await bookApi.updateStatus(statusModal.book._id, statusModal.trangThaiLuuThong)
    toastStore.success('Cập nhật trạng thái lưu thông thành công!')
    statusModal.show = false
    loadBooks()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể đổi trạng thái lưu thông.')
  } finally {
    statusModal.saving = false
  }
}

// Xóa đầu sách (BR-11)
function openDeleteConfirm(book) {
  if ((book.soQuyenDangMuon ?? 0) > 0) return
  deleteModal.book = book
  deleteModal.show = true
}

async function handleDeleteBook() {
  if (!deleteModal.book) return
  deleteModal.loading = true
  try {
    await bookApi.remove(deleteModal.book._id)
    toastStore.success('Đã xóa đầu sách thành công.')
    deleteModal.show = false
    loadBooks()
  } catch (err) {
    toastStore.error(
      err.response?.data?.message ||
        'Không thể xóa sách đã phát sinh giao dịch. Hãy chuyển sang Ngừng lưu thông.'
    )
    deleteModal.show = false
  } finally {
    deleteModal.loading = false
  }
}

onMounted(() => {
  loadPublishers()
  loadBooks()
})
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Thanh công cụ -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo mã, tên sách, tác giả..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select
        v-model="filters.nhaXuatBanId"
        class="form-select filter-select"
        @change="handleSearch"
      >
        <option value="">Tất cả Nhà xuất bản</option>
        <option v-for="nxb in allPublishers" :key="nxb._id" :value="nxb._id">
          {{ nxb.tenNXB }}
        </option>
      </select>

      <select
        v-model="filters.trangThaiLuuThong"
        class="form-select filter-select-sm"
        @change="handleSearch"
      >
        <option value="">Tất cả trạng thái</option>
        <option value="DANG_LUU_THONG">Đang lưu thông</option>
        <option value="TAM_NGUNG">Tạm ngưng</option>
        <option value="NGUNG_LUU_THONG">Ngừng lưu thông</option>
      </select>

      <div class="form-check ms-1 mb-0">
        <input
          id="staffChkAvailable"
          v-model="filters.chiConSan"
          type="checkbox"
          class="form-check-input"
          @change="handleSearch"
        />
        <label for="staffChkAvailable" class="form-check-label small user-select-none">
          Còn sách khả dụng
        </label>
      </div>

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
        @click="loadBooks"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>

      <button type="button" class="btn btn-primary ms-auto" @click="openCreateModal">
        <i class="fas fa-plus me-1"></i>Thêm mới
      </button>
    </div>

    <!-- Bảng danh sách Đầu sách -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 52px">STT</th>
            <th style="width: 92px">Mã sách</th>
            <th>Tên sách & Tác giả</th>
            <th>NXB & Năm XB</th>
            <th class="text-end" style="width: 115px">Giá bìa</th>
            <th class="text-center" style="width: 155px">Tồn kho</th>
            <th class="text-center" style="width: 140px">Lưu thông</th>
            <th class="text-center" style="width: 155px">Tác vụ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && books.length === 0">
            <td colspan="8" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải dữ liệu...
            </td>
          </tr>

          <tr v-else-if="books.length === 0">
            <td colspan="8" class="text-center py-5 text-muted">
              <i class="fas fa-book-open fa-2x opacity-50 d-block mb-2"></i>
              Không tìm thấy đầu sách nào phù hợp.
            </td>
          </tr>

          <tr v-for="(book, idx) in books" :key="book._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="fw-semibold tabular-nums">{{ book.maSach }}</td>
            <td>
              <div class="fw-semibold text-primary">{{ book.tenSach }}</div>
              <small class="text-muted">{{ book.nguonGocTacGia || '—' }}</small>
            </td>
            <td>
              <div>{{ book.nhaXuatBanId?.tenNXB || book.maNXB || '—' }}</div>
              <small class="text-muted tabular-nums">Năm XB: {{ book.namXuatBan || '—' }}</small>
            </td>
            <td class="text-end fw-medium tabular-nums">{{ formatCurrency(book.donGia) }}</td>
            <td class="text-center tabular-nums">
              <div
                :title="`Tổng: ${book.tongSoQuyen} | Khả dụng: ${book.soQuyenKhaDung} | Đang mượn: ${book.soQuyenDangMuon} | Hư hỏng: ${book.soQuyenHuHong} | Mất: ${book.soQuyenDaMat || 0}`"
              >
                <span
                  class="fw-bold"
                  :class="book.soQuyenKhaDung > 0 ? 'text-success' : 'text-danger'"
                >
                  {{ book.soQuyenKhaDung }}
                </span>
                <span class="text-muted"> / {{ book.tongSoQuyen }}</span>
                <div class="small text-muted">
                  Mượn: {{ book.soQuyenDangMuon }} · Hỏng: {{ book.soQuyenHuHong }}
                </div>
              </div>
            </td>
            <td class="text-center">
              <StatusBadge type="luuThong" :value="book.trangThaiLuuThong" />
            </td>
            <td class="text-center">
              <div class="d-inline-flex gap-1">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-warning"
                  title="Sửa thông tin sách"
                  @click="openEditModal(book)"
                >
                  <i class="fas fa-pen-to-square"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-info"
                  title="Điều chỉnh tồn kho (BR-12)"
                  @click="openInventoryModal(book)"
                >
                  <i class="fas fa-boxes-stacked"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-secondary"
                  title="Đổi trạng thái lưu thông"
                  @click="openStatusModal(book)"
                >
                  <i class="fas fa-sliders"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-danger"
                  :disabled="(book.soQuyenDangMuon ?? 0) > 0"
                  :title="
                    (book.soQuyenDangMuon ?? 0) > 0
                      ? 'Không thể xóa sách đang có độc giả mượn. Hãy chuyển Ngừng lưu thông.'
                      : 'Xóa đầu sách'
                  "
                  @click="openDeleteConfirm(book)"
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

    <!-- Modal 1: Thêm / Sửa Thông tin Sách -->
    <Teleport to="body">
      <div v-if="formModal.show" class="modal-backdrop-custom" @click.self="closeFormModal">
        <div class="form-dialog form-dialog-lg modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-book text-primary me-2"></i>
              {{ formModal.mode === 'create' ? 'Thêm Đầu sách mới' : 'Cập nhật Thông tin Đầu sách' }}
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

              <div v-if="formModal.mode === 'edit'" class="alert alert-light border py-2 px-3 small">
                <i class="fas fa-circle-info text-primary me-1"></i>
                Để thay đổi số lượng tồn kho, vui lòng sử dụng nút
                <strong>Điều chỉnh tồn kho</strong> (<i class="fas fa-boxes-stacked"></i>) ngoài bảng
                để hệ thống ghi nhật ký kiểm kê.
              </div>

              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label">Mã sách</label>
                  <input
                    v-model="form.maSach"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.maSach }"
                    placeholder="Để trống tự sinh (S0006...)"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.maSach" class="invalid-feedback">
                    {{ fieldErrors.maSach }}
                  </div>
                </div>

                <div class="col-md-8">
                  <label class="form-label">Tên sách <span class="text-danger">*</span></label>
                  <input
                    v-model="form.tenSach"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.tenSach }"
                    placeholder="Nhập tên đầu sách"
                    :disabled="formModal.saving"
                    required
                  />
                  <div v-if="fieldErrors.tenSach" class="invalid-feedback">
                    {{ fieldErrors.tenSach }}
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label">
                    Tác giả / Nguồn gốc <span class="text-danger">*</span>
                  </label>
                  <input
                    v-model="form.nguonGocTacGia"
                    type="text"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.nguonGocTacGia }"
                    placeholder="Nhập tên tác giả"
                    :disabled="formModal.saving"
                    required
                  />
                  <div v-if="fieldErrors.nguonGocTacGia" class="invalid-feedback">
                    {{ fieldErrors.nguonGocTacGia }}
                  </div>
                </div>

                <div class="col-md-6">
                  <label class="form-label">
                    Nhà xuất bản <span class="text-danger">*</span>
                  </label>
                  <select
                    v-model="form.nhaXuatBanId"
                    class="form-select"
                    :class="{ 'is-invalid': fieldErrors.nhaXuatBanId }"
                    :disabled="formModal.saving"
                  >
                    <option value="">-- Chọn Nhà xuất bản --</option>
                    <option
                      v-for="nxb in formModal.mode === 'create' ? activePublishers : allPublishers"
                      :key="nxb._id"
                      :value="nxb._id"
                    >
                      {{ nxb.tenNXB }} ({{ nxb.maNXB }})
                    </option>
                  </select>
                  <div v-if="fieldErrors.nhaXuatBanId" class="invalid-feedback">
                    {{ fieldErrors.nhaXuatBanId }}
                  </div>
                </div>

                <div class="col-md-4">
                  <label class="form-label">Năm xuất bản <span class="text-danger">*</span></label>
                  <input
                    v-model.number="form.namXuatBan"
                    type="number"
                    min="1900"
                    :max="new Date().getFullYear() + 1"
                    class="form-control"
                    :disabled="formModal.saving"
                  />
                </div>

                <div class="col-md-4">
                  <label class="form-label">Giá bìa (VNĐ) <span class="text-danger">*</span></label>
                  <input
                    v-model.number="form.donGia"
                    type="number"
                    min="0"
                    step="1000"
                    class="form-control"
                    :class="{ 'is-invalid': fieldErrors.donGia }"
                    :disabled="formModal.saving"
                  />
                  <div v-if="fieldErrors.donGia" class="invalid-feedback">
                    {{ fieldErrors.donGia }}
                  </div>
                </div>

                <div class="col-md-4">
                  <label class="form-label">Trạng thái lưu thông</label>
                  <select
                    v-model="form.trangThaiLuuThong"
                    class="form-select"
                    :disabled="formModal.saving"
                  >
                    <option value="DANG_LUU_THONG">Đang lưu thông</option>
                    <option value="TAM_NGUNG">Tạm ngưng</option>
                    <option value="NGUNG_LUU_THONG">Ngừng lưu thông</option>
                  </select>
                </div>

                <!-- Chỉ hiển thị khi Tạo mới -->
                <template v-if="formModal.mode === 'create'">
                  <div class="col-md-6">
                    <label class="form-label">
                      Tổng số quyển ban đầu <span class="text-danger">*</span>
                    </label>
                    <input
                      v-model.number="form.tongSoQuyen"
                      type="number"
                      min="0"
                      class="form-control"
                      :class="{ 'is-invalid': fieldErrors.tongSoQuyen }"
                      :disabled="formModal.saving"
                    />
                    <div v-if="fieldErrors.tongSoQuyen" class="invalid-feedback">
                      {{ fieldErrors.tongSoQuyen }}
                    </div>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label">Số quyển hư hỏng ban đầu</label>
                    <input
                      v-model.number="form.soQuyenHuHong"
                      type="number"
                      min="0"
                      class="form-control"
                      :class="{ 'is-invalid': fieldErrors.soQuyenHuHong }"
                      :disabled="formModal.saving"
                    />
                    <div v-if="fieldErrors.soQuyenHuHong" class="invalid-feedback">
                      {{ fieldErrors.soQuyenHuHong }}
                    </div>
                  </div>
                </template>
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

    <!-- Modal 2: Điều chỉnh tồn kho (BR-12) -->
    <Teleport to="body">
      <div
        v-if="inventoryModal.show && inventoryModal.book"
        class="modal-backdrop-custom"
        @click.self="closeInventoryModal"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-boxes-stacked text-info me-2"></i>Điều chỉnh tồn kho
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              :disabled="inventoryModal.saving"
              @click="closeInventoryModal"
            ></button>
          </div>

          <form @submit.prevent="handleSubmitInventory" novalidate>
            <div class="dialog-body">
              <div class="mb-3 p-2 bg-light rounded border small">
                <div class="fw-bold text-primary">
                  {{ inventoryModal.book.maSach }} — {{ inventoryModal.book.tenSach }}
                </div>
                <div class="text-muted mt-1 tabular-nums">
                  Đang cho mượn hiện tại:
                  <strong class="text-dark">{{ inventoryModal.book.soQuyenDangMuon }}</strong> quyển
                  · Khả dụng sau điều chỉnh:
                  <strong :class="previewAvailable >= 0 ? 'text-success' : 'text-danger'">
                    {{ previewAvailable }}
                  </strong>
                  quyển
                </div>
              </div>

              <div
                v-if="inventoryModal.errorMessage"
                class="alert alert-danger py-2 px-3 small"
                role="alert"
              >
                <i class="fas fa-circle-exclamation me-1"></i>{{ inventoryModal.errorMessage }}
              </div>

              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label">
                    Tổng số quyển mới <span class="text-danger">*</span>
                  </label>
                  <input
                    v-model.number="inventoryModal.tongSoQuyen"
                    type="number"
                    min="0"
                    class="form-control"
                    :disabled="inventoryModal.saving"
                  />
                </div>

                <div class="col-md-6">
                  <label class="form-label">
                    Số quyển hư hỏng mới <span class="text-danger">*</span>
                  </label>
                  <input
                    v-model.number="inventoryModal.soQuyenHuHong"
                    type="number"
                    min="0"
                    class="form-control"
                    :disabled="inventoryModal.saving"
                  />
                </div>
              </div>

              <div class="mb-0">
                <label class="form-label">
                  Lý do điều chỉnh <span class="text-danger">*</span>
                </label>
                <textarea
                  v-model="inventoryModal.lyDo"
                  rows="3"
                  class="form-control"
                  placeholder="VD: Nhập bổ sung 5 quyển mới / kiểm kê phát hiện 1 quyển rách bìa..."
                  :disabled="inventoryModal.saving"
                ></textarea>
              </div>
            </div>

            <div class="dialog-footer d-flex justify-content-end gap-2">
              <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="inventoryModal.saving"
                @click="closeInventoryModal"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                class="btn btn-info"
                :disabled="inventoryModal.saving || !isInventoryValid"
              >
                <i
                  class="fas me-1"
                  :class="inventoryModal.saving ? 'fa-spinner fa-spin' : 'fa-check'"
                ></i>
                {{ inventoryModal.saving ? 'Đang cập nhật...' : 'Xác nhận điều chỉnh' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Modal 3: Đổi trạng thái lưu thông -->
    <Teleport to="body">
      <div
        v-if="statusModal.show && statusModal.book"
        class="modal-backdrop-custom"
        @click.self="statusModal.show = false"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true" style="max-width: 420px">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-sliders text-secondary me-2"></i>Đổi trạng thái lưu thông
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              :disabled="statusModal.saving"
              @click="statusModal.show = false"
            ></button>
          </div>

          <div class="dialog-body">
            <p class="small text-muted mb-2">
              Đầu sách: <strong>{{ statusModal.book.tenSach }}</strong> ({{ statusModal.book.maSach }})
            </p>
            <label class="form-label">Trạng thái mới</label>
            <select
              v-model="statusModal.trangThaiLuuThong"
              class="form-select"
              :disabled="statusModal.saving"
            >
              <option value="DANG_LUU_THONG">Đang lưu thông</option>
              <option value="TAM_NGUNG">Tạm ngưng</option>
              <option value="NGUNG_LUU_THONG">Ngừng lưu thông</option>
            </select>
          </div>

          <div class="dialog-footer d-flex justify-content-end gap-2">
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="statusModal.saving"
              @click="statusModal.show = false"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="statusModal.saving"
              @click="handleSubmitStatus"
            >
              <i v-if="statusModal.saving" class="fas fa-spinner fa-spin me-1"></i>
              {{ statusModal.saving ? 'Đang lưu...' : 'Lưu trạng thái' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Modal 4: Xác nhận xóa vật lý -->
    <ConfirmModal
      :show="deleteModal.show"
      title="Xóa Đầu sách"
      :message="
        deleteModal.book
          ? `Bạn có chắc muốn xóa vĩnh viễn đầu sách &quot;${deleteModal.book.tenSach}&quot; (${deleteModal.book.maSach})? Nếu sách đã từng có giao dịch mượn, hệ thống sẽ từ chối xóa để bảo toàn lịch sử.`
          : ''
      "
      confirm-text="Xóa vĩnh viễn"
      confirm-variant="danger"
      :loading="deleteModal.loading"
      @confirm="handleDeleteBook"
      @cancel="deleteModal.show = false"
    />
  </div>
</template>

<style scoped>
.filter-select {
  width: 210px;
}

.filter-select-sm {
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
  max-width: 520px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}

.form-dialog-lg {
  max-width: 660px;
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
