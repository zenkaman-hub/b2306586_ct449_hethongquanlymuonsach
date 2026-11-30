<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { publisherApi } from '@/api/publisher.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'

const toastStore = useToastStore()

const publishers = ref([])
const loading = ref(false)

const filters = reactive({
  tuKhoa: '',
  trangThai: '',
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Modal Thêm / Sửa NXB
const formModal = reactive({
  show: false,
  mode: 'create', // 'create' | 'edit'
  editingId: null,
  saving: false,
  errorMessage: '',
})

const form = reactive({
  maNXB: '',
  tenNXB: '',
  diaChi: '',
  trangThai: 'HOAT_DONG',
})

const fieldErrors = reactive({})

// Modal xác nhận đổi trạng thái / xóa
const confirmModal = reactive({
  show: false,
  action: '', // 'status' | 'delete'
  target: null,
  title: '',
  message: '',
  confirmText: 'Xác nhận',
  confirmVariant: 'danger',
  loading: false,
})

const hasActiveFilters = computed(() => Boolean(filters.tuKhoa.trim() || filters.trangThai))

async function loadPublishers() {
  loading.value = true
  try {
    const res = await publisherApi.getList({
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      trangThai: filters.trangThai,
    })
    publishers.value = res.data?.danhSach || []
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
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách nhà xuất bản.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadPublishers()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.trangThai = ''
  filters.page = 1
  loadPublishers()
}

function handlePageChange(newPage) {
  filters.page = newPage
  loadPublishers()
}

function clearFormErrors() {
  formModal.errorMessage = ''
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function openCreateModal() {
  clearFormErrors()
  formModal.mode = 'create'
  formModal.editingId = null
  form.maNXB = ''
  form.tenNXB = ''
  form.diaChi = ''
  form.trangThai = 'HOAT_DONG'
  formModal.show = true
}

function openEditModal(pub) {
  clearFormErrors()
  formModal.mode = 'edit'
  formModal.editingId = pub._id
  form.maNXB = pub.maNXB || ''
  form.tenNXB = pub.tenNXB || ''
  form.diaChi = pub.diaChi || ''
  form.trangThai = pub.trangThai || 'HOAT_DONG'
  formModal.show = true
}

function closeFormModal() {
  if (formModal.saving) return
  formModal.show = false
}

async function handleSubmitForm() {
  clearFormErrors()
  if (!form.tenNXB.trim()) {
    fieldErrors.tenNXB = 'Vui lòng nhập tên nhà xuất bản.'
    return
  }

  formModal.saving = true
  try {
    const payload = {
      tenNXB: form.tenNXB.trim(),
      diaChi: form.diaChi.trim(),
      trangThai: form.trangThai,
    }
    if (form.maNXB.trim()) {
      payload.maNXB = form.maNXB.trim()
    }

    if (formModal.mode === 'create') {
      await publisherApi.create(payload)
      toastStore.success('Thêm nhà xuất bản mới thành công!')
    } else {
      await publisherApi.update(formModal.editingId, payload)
      toastStore.success('Cập nhật thông tin nhà xuất bản thành công!')
    }

    formModal.show = false
    loadPublishers()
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

function openToggleStatusConfirm(pub) {
  const isDisabling = pub.trangThai === 'HOAT_DONG'
  confirmModal.action = 'status'
  confirmModal.target = pub
  confirmModal.title = isDisabling ? 'Ngừng hoạt động Nhà xuất bản' : 'Kích hoạt lại Nhà xuất bản'
  confirmModal.message = isDisabling
    ? `Bạn có chắc muốn chuyển "${pub.tenNXB}" (${pub.maNXB}) sang trạng thái Ngừng hoạt động? Sau khi ngừng, sẽ không thể thêm đầu sách mới thuộc NXB này.`
    : `Bạn có chắc muốn kích hoạt lại "${pub.tenNXB}" (${pub.maNXB})?`
  confirmModal.confirmText = isDisabling ? 'Ngừng hoạt động' : 'Kích hoạt lại'
  confirmModal.confirmVariant = isDisabling ? 'warning' : 'success'
  confirmModal.show = true
}

function openDeleteConfirm(pub) {
  if (pub.soDauSach > 0) return
  confirmModal.action = 'delete'
  confirmModal.target = pub
  confirmModal.title = 'Xóa Nhà xuất bản'
  confirmModal.message = `Bạn có chắc chắn muốn xóa vĩnh viễn nhà xuất bản "${pub.tenNXB}" (${pub.maNXB})? Thao tác này không thể hoàn tác.`
  confirmModal.confirmText = 'Xóa vĩnh viễn'
  confirmModal.confirmVariant = 'danger'
  confirmModal.show = true
}

async function handleConfirmAction() {
  if (!confirmModal.target) return
  confirmModal.loading = true
  try {
    if (confirmModal.action === 'status') {
      const nextStatus =
        confirmModal.target.trangThai === 'HOAT_DONG' ? 'NGUNG_HOAT_DONG' : 'HOAT_DONG'
      await publisherApi.updateStatus(confirmModal.target._id, nextStatus)
      toastStore.success(
        nextStatus === 'NGUNG_HOAT_DONG'
          ? 'Đã chuyển nhà xuất bản sang Ngừng hoạt động.'
          : 'Đã kích hoạt lại nhà xuất bản.'
      )
    } else if (confirmModal.action === 'delete') {
      await publisherApi.remove(confirmModal.target._id)
      toastStore.success('Đã xóa nhà xuất bản thành công.')
    }
    confirmModal.show = false
    loadPublishers()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Thao tác thất bại.')
  } finally {
    confirmModal.loading = false
  }
}

onMounted(loadPublishers)
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Thanh công cụ (Toolbar chuẩn Web Admin) -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo mã, tên, địa chỉ NXB..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select
        v-model="filters.trangThai"
        class="form-select filter-select"
        @change="handleSearch"
      >
        <option value="">Tất cả trạng thái</option>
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
        @click="loadPublishers"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>

      <button type="button" class="btn btn-primary ms-auto" @click="openCreateModal">
        <i class="fas fa-plus me-1"></i>Thêm mới
      </button>
    </div>

    <!-- Bảng dữ liệu -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 56px">STT</th>
            <th style="width: 110px">Mã NXB</th>
            <th>Tên nhà xuất bản</th>
            <th>Địa chỉ</th>
            <th class="text-center" style="width: 115px">Số đầu sách</th>
            <th class="text-center" style="width: 145px">Trạng thái</th>
            <th class="text-center" style="width: 130px">Tác vụ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && publishers.length === 0">
            <td colspan="7" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải dữ liệu...
            </td>
          </tr>

          <tr v-else-if="publishers.length === 0">
            <td colspan="7" class="text-center py-5 text-muted">
              <i class="fas fa-building fa-2x opacity-50 d-block mb-2"></i>
              Không tìm thấy nhà xuất bản nào phù hợp.
            </td>
          </tr>

          <tr v-for="(pub, idx) in publishers" :key="pub._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="fw-semibold tabular-nums">{{ pub.maNXB }}</td>
            <td class="fw-semibold text-primary">{{ pub.tenNXB }}</td>
            <td>{{ pub.diaChi || '—' }}</td>
            <td class="text-center tabular-nums">
              <span class="badge bg-light text-dark border px-2 py-1">
                {{ pub.soDauSach ?? 0 }}
              </span>
            </td>
            <td class="text-center">
              <StatusBadge type="hoSo" :value="pub.trangThai" />
            </td>
            <td class="text-center">
              <div class="d-inline-flex gap-1">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-warning"
                  title="Sửa thông tin"
                  @click="openEditModal(pub)"
                >
                  <i class="fas fa-pen-to-square"></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm"
                  :class="pub.trangThai === 'HOAT_DONG' ? 'btn-secondary' : 'btn-success'"
                  :title="
                    pub.trangThai === 'HOAT_DONG' ? 'Ngừng hoạt động' : 'Kích hoạt lại'
                  "
                  @click="openToggleStatusConfirm(pub)"
                >
                  <i
                    class="fas"
                    :class="pub.trangThai === 'HOAT_DONG' ? 'fa-ban' : 'fa-circle-check'"
                  ></i>
                </button>

                <button
                  type="button"
                  class="btn btn-icon-sm btn-danger"
                  :disabled="(pub.soDauSach ?? 0) > 0"
                  :title="
                    (pub.soDauSach ?? 0) > 0
                      ? 'Không thể xóa NXB đã có đầu sách tham chiếu. Hãy dùng Ngừng hoạt động.'
                      : 'Xóa nhà xuất bản'
                  "
                  @click="openDeleteConfirm(pub)"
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

    <!-- Modal Thêm / Sửa Nhà xuất bản -->
    <Teleport to="body">
      <div v-if="formModal.show" class="modal-backdrop-custom" @click.self="closeFormModal">
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-building text-primary me-2"></i>
              {{ formModal.mode === 'create' ? 'Thêm Nhà xuất bản mới' : 'Cập nhật Nhà xuất bản' }}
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

              <div class="mb-3">
                <label class="form-label">Mã Nhà xuất bản</label>
                <input
                  v-model="form.maNXB"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.maNXB }"
                  placeholder="Để trống để hệ thống tự sinh (VD: NXB004)"
                  :disabled="formModal.saving"
                />
                <div v-if="fieldErrors.maNXB" class="invalid-feedback">
                  {{ fieldErrors.maNXB }}
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">
                  Tên Nhà xuất bản <span class="text-danger">*</span>
                </label>
                <input
                  v-model="form.tenNXB"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.tenNXB }"
                  placeholder="Nhập tên nhà xuất bản"
                  :disabled="formModal.saving"
                  required
                />
                <div v-if="fieldErrors.tenNXB" class="invalid-feedback">
                  {{ fieldErrors.tenNXB }}
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label">Địa chỉ</label>
                <input
                  v-model="form.diaChi"
                  type="text"
                  class="form-control"
                  :class="{ 'is-invalid': fieldErrors.diaChi }"
                  placeholder="Nhập địa chỉ nhà xuất bản"
                  :disabled="formModal.saving"
                />
                <div v-if="fieldErrors.diaChi" class="invalid-feedback">
                  {{ fieldErrors.diaChi }}
                </div>
              </div>

              <div class="mb-0">
                <label class="form-label">Trạng thái</label>
                <select v-model="form.trangThai" class="form-select" :disabled="formModal.saving">
                  <option value="HOAT_DONG">Đang hoạt động</option>
                  <option value="NGUNG_HOAT_DONG">Ngừng hoạt động</option>
                </select>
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
      :loading="confirmModal.loading"
      @confirm="handleConfirmAction"
      @cancel="confirmModal.show = false"
    />
  </div>
</template>

<style scoped>
.filter-select {
  width: 190px;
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
  max-width: 500px;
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
