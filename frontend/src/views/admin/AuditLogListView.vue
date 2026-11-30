<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { systemApi } from '@/api/system.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatDateTime } from '@/utils/format'

const toastStore = useToastStore()

const logs = ref([])
const loading = ref(false)

const ACTION_OPTIONS = [
  { value: 'LAP_PHIEU_MUON', label: 'Lập phiếu mượn' },
  { value: 'XAC_NHAN_TRA_SACH', label: 'Xác nhận trả sách' },
  { value: 'GHI_NHAN_HU_HONG', label: 'Ghi nhận hư hỏng' },
  { value: 'GHI_NHAN_MAT_SACH', label: 'Ghi nhận mất sách' },
  { value: 'GIA_HAN_MUON', label: 'Gia hạn mượn' },
  { value: 'DIEU_CHINH_SO_LUONG_SACH', label: 'Điều chỉnh tồn kho sách' },
  { value: 'KHOA_TAI_KHOAN', label: 'Khóa tài khoản' },
  { value: 'MO_KHOA_TAI_KHOAN', label: 'Mở khóa tài khoản' },
  { value: 'HAN_CHE_QUYEN_MUON', label: 'Hạn chế quyền mượn' },
  { value: 'MO_QUYEN_MUON', label: 'Mở quyền mượn' },
  { value: 'XAC_NHAN_THANH_TOAN_PHAT', label: 'Thu tiền phạt' },
  { value: 'MIEN_PHAT', label: 'Miễn phạt' },
  { value: 'HUY_PHAT', label: 'Hủy phạt' },
  { value: 'CAP_NHAT_CAU_HINH', label: 'Cập nhật cấu hình' },
]

const COLLECTION_OPTIONS = [
  { value: 'phieu_muon', label: 'Phiếu mượn' },
  { value: 'khoan_phat', label: 'Khoản phạt' },
  { value: 'sach', label: 'Đầu sách' },
  { value: 'doc_gia', label: 'Độc giả' },
  { value: 'nhan_vien', label: 'Nhân viên' },
  { value: 'tai_khoan', label: 'Tài khoản' },
  { value: 'nha_xuat_ban', label: 'Nhà xuất bản' },
  { value: 'cau_hinh_thu_vien', label: 'Cấu hình thư viện' },
]

const ACTION_LABEL_MAP = Object.fromEntries(ACTION_OPTIONS.map((o) => [o.value, o.label]))
const COLLECTION_LABEL_MAP = Object.fromEntries(COLLECTION_OPTIONS.map((o) => [o.value, o.label]))

const filters = reactive({
  tuKhoa: '',
  hanhDong: '',
  doiTuongCollection: '',
  vaiTroNguoiThucHien: '',
  tuNgay: '',
  denNgay: '',
  page: 1,
  limit: 20,
})

const pagination = reactive({
  page: 1,
  limit: 20,
  totalItems: 0,
  totalPages: 1,
})

const diffModal = reactive({
  show: false,
  loading: false,
  log: null,
})

const hasActiveFilters = computed(() =>
  Boolean(
    filters.tuKhoa.trim() ||
      filters.hanhDong ||
      filters.doiTuongCollection ||
      filters.vaiTroNguoiThucHien ||
      filters.tuNgay ||
      filters.denNgay
  )
)

function formatJson(obj) {
  if (obj === null || obj === undefined) return 'Không có dữ liệu'
  try {
    return JSON.stringify(obj, null, 2)
  } catch {
    return String(obj)
  }
}

async function loadLogs() {
  loading.value = true
  try {
    const res = await systemApi.getAuditLogs({
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      hanhDong: filters.hanhDong,
      doiTuongCollection: filters.doiTuongCollection,
      vaiTroNguoiThucHien: filters.vaiTroNguoiThucHien,
      tuNgay: filters.tuNgay,
      denNgay: filters.denNgay,
    })
    logs.value = res.data?.danhSach || []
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
    toastStore.error(err.response?.data?.message || 'Không thể tải nhật ký hệ thống.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadLogs()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.hanhDong = ''
  filters.doiTuongCollection = ''
  filters.vaiTroNguoiThucHien = ''
  filters.tuNgay = ''
  filters.denNgay = ''
  filters.page = 1
  loadLogs()
}

async function openDiffModal(log) {
  diffModal.log = log
  diffModal.show = true
  diffModal.loading = true
  try {
    const res = await systemApi.getAuditLogById(log._id)
    if (res.data) diffModal.log = res.data
  } catch {
    // Giữ bản ghi hiện có
  } finally {
    diffModal.loading = false
  }
}

onMounted(loadLogs)
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Toolbar lọc đa tiêu chí -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo lý do ghi nhật ký..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select v-model="filters.hanhDong" class="form-select filter-select" @change="handleSearch">
        <option value="">Tất cả hành động</option>
        <option v-for="opt in ACTION_OPTIONS" :key="opt.value" :value="opt.value">
          {{ opt.label }}
        </option>
      </select>

      <select
        v-model="filters.doiTuongCollection"
        class="form-select filter-select-sm"
        @change="handleSearch"
      >
        <option value="">Tất cả đối tượng</option>
        <option v-for="opt in COLLECTION_OPTIONS" :key="opt.value" :value="opt.value">
          {{ opt.label }}
        </option>
      </select>

      <select
        v-model="filters.vaiTroNguoiThucHien"
        class="form-select filter-select-xs"
        @change="handleSearch"
      >
        <option value="">Mọi vai trò</option>
        <option value="QUAN_TRI">Quản trị viên</option>
        <option value="THU_THU">Thủ thư</option>
        <option value="DOC_GIA">Độc giả</option>
      </select>

      <input
        v-model="filters.tuNgay"
        type="date"
        class="form-control filter-date"
        title="Từ ngày"
        @change="handleSearch"
      />
      <input
        v-model="filters.denNgay"
        type="date"
        class="form-control filter-date"
        title="Đến ngày"
        @change="handleSearch"
      />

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
        class="btn btn-refresh ms-auto"
        title="Làm mới nhật ký"
        :disabled="loading"
        @click="loadLogs"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>
    </div>

    <!-- Bảng Nhật ký (Immutable — chỉ đọc) -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 50px">STT</th>
            <th style="width: 155px">Thời điểm</th>
            <th style="width: 160px">Người thực hiện</th>
            <th style="width: 190px">Hành động</th>
            <th style="width: 135px">Đối tượng</th>
            <th>Lý do / Ghi chú</th>
            <th class="text-center" style="width: 85px">Chi tiết</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && logs.length === 0">
            <td colspan="7" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải nhật ký hệ thống...
            </td>
          </tr>

          <tr v-else-if="logs.length === 0">
            <td colspan="7" class="text-center py-5 text-muted">
              <i class="fas fa-clock-rotate-left fa-2x opacity-50 d-block mb-2"></i>
              Không có bản ghi nhật ký nào phù hợp.
            </td>
          </tr>

          <tr v-for="(log, idx) in logs" :key="log._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="small tabular-nums text-nowrap">{{ formatDateTime(log.thoiDiem) }}</td>
            <td class="small">
              <div class="fw-semibold">{{ log.nguoiThucHienId?.tenDangNhap || 'Hệ thống' }}</div>
              <StatusBadge
                v-if="log.vaiTroNguoiThucHien"
                type="vaiTro"
                :value="log.vaiTroNguoiThucHien"
              />
            </td>
            <td class="small">
              <span class="badge bg-light text-dark border fw-semibold">
                {{ ACTION_LABEL_MAP[log.hanhDong] || log.hanhDong }}
              </span>
            </td>
            <td class="small">
              {{ COLLECTION_LABEL_MAP[log.doiTuongCollection] || log.doiTuongCollection }}
            </td>
            <td class="small">{{ log.lyDo || '—' }}</td>
            <td class="text-center">
              <button
                type="button"
                class="btn btn-icon-sm btn-info"
                title="Xem chi tiết dữ liệu trước / sau (Diff)"
                @click="openDiffModal(log)"
              >
                <i class="fas fa-code-compare"></i>
              </button>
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
      @change-page="(p) => { filters.page = p; loadLogs() }"
    />

    <!-- Modal So sánh Dữ liệu trước / sau (Diff) -->
    <Teleport to="body">
      <div
        v-if="diffModal.show && diffModal.log"
        class="modal-backdrop-custom"
        @click.self="diffModal.show = false"
      >
        <div class="diff-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-code-compare text-info me-2"></i>
              Chi tiết thay đổi —
              {{ ACTION_LABEL_MAP[diffModal.log.hanhDong] || diffModal.log.hanhDong }}
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              @click="diffModal.show = false"
            ></button>
          </div>

          <div class="dialog-body">
            <div class="row g-2 small mb-3 p-2 bg-light rounded border">
              <div class="col-md-4">
                <span class="text-muted">Thời điểm:</span>
                <div class="fw-semibold tabular-nums">{{ formatDateTime(diffModal.log.thoiDiem) }}</div>
              </div>
              <div class="col-md-4">
                <span class="text-muted">Người thực hiện:</span>
                <div class="fw-semibold">
                  {{ diffModal.log.nguoiThucHienId?.tenDangNhap || 'Hệ thống' }}
                </div>
              </div>
              <div class="col-md-4">
                <span class="text-muted">Đối tượng:</span>
                <div class="fw-semibold">
                  {{
                    COLLECTION_LABEL_MAP[diffModal.log.doiTuongCollection] ||
                    diffModal.log.doiTuongCollection
                  }}
                </div>
              </div>
              <div class="col-12 border-top pt-2 mt-1">
                <span class="text-muted">Lý do:</span>
                <span class="ms-1 fw-medium">{{ diffModal.log.lyDo || '—' }}</span>
              </div>
            </div>

            <div class="row g-3">
              <div class="col-md-6">
                <div class="small fw-bold text-danger mb-1">
                  <i class="fas fa-minus-circle me-1"></i>Dữ liệu trước (duLieuTruoc)
                </div>
                <pre class="diff-pre diff-before">{{ formatJson(diffModal.log.duLieuTruoc) }}</pre>
              </div>

              <div class="col-md-6">
                <div class="small fw-bold text-success mb-1">
                  <i class="fas fa-plus-circle me-1"></i>Dữ liệu sau (duLieuSau)
                </div>
                <pre class="diff-pre diff-after">{{ formatJson(diffModal.log.duLieuSau) }}</pre>
              </div>
            </div>
          </div>

          <div class="dialog-footer d-flex justify-content-end">
            <button
              type="button"
              class="btn btn-outline-secondary"
              @click="diffModal.show = false"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.filter-select {
  width: 195px;
}

.filter-select-sm {
  width: 165px;
}

.filter-select-xs {
  width: 145px;
}

.filter-date {
  width: 145px;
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

.diff-dialog {
  background: #ffffff;
  border-radius: 6px;
  width: 100%;
  max-width: 860px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.24);
  overflow: hidden;
}

.dialog-header {
  padding: 14px 18px;
  background: #f8f9fa;
  border-bottom: 1px solid var(--border-color);
}

.dialog-body {
  padding: 18px;
  overflow-y: auto;
}

.dialog-footer {
  padding: 12px 18px;
  background: #f8f9fa;
  border-top: 1px solid var(--border-color);
}

.diff-pre {
  font-size: 12px;
  line-height: 1.45;
  padding: 12px;
  border-radius: 5px;
  max-height: 320px;
  overflow: auto;
  margin-bottom: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.diff-before {
  background-color: #fff5f5;
  border: 1px solid #f5c2c7;
  color: #842029;
}

.diff-after {
  background-color: #f0fff4;
  border: 1px solid #badbcc;
  color: #0f5132;
}
</style>
