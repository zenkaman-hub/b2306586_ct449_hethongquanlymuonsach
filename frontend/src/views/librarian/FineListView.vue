<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { fineApi } from '@/api/fine.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const toastStore = useToastStore()

const fines = ref([])
const loading = ref(false)

const filters = reactive({
  tuKhoa: '',
  trangThai: '',
  loaiPhat: '',
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Modal Xem chi tiết khoản phạt
const detailModal = reactive({
  show: false,
  fine: null,
})

// Modal Thu tiền phạt
const payModal = reactive({
  show: false,
  fine: null,
  soTienThu: 0,
  ghiChuXuLy: '',
  saving: false,
  errorMessage: '',
})

// ConfirmModal cho Miễn phạt / Hủy phạt
const confirmModal = reactive({
  show: false,
  action: '', // 'waive' | 'cancel'
  fine: null,
  title: '',
  message: '',
  confirmText: 'Xác nhận',
  confirmVariant: 'info',
  reasonLabel: 'Ghi chú xử lý',
  reasonPlaceholder: 'Nhập lý do chi tiết...',
  loading: false,
})

const hasActiveFilters = computed(() =>
  Boolean(filters.tuKhoa.trim() || filters.trangThai || filters.loaiPhat)
)

function getRemaining(fine) {
  if (typeof fine.soTienConNo === 'number') return fine.soTienConNo
  return Math.max(0, Number(fine.soTienPhat || 0) - Number(fine.soTienDaThanhToan || 0))
}

function isActionable(fine) {
  return ['CHUA_THANH_TOAN', 'THANH_TOAN_MOT_PHAN'].includes(fine.trangThai)
}

function canCancelFine(fine) {
  return fine.trangThai === 'CHUA_THANH_TOAN' && Number(fine.soTienDaThanhToan || 0) === 0
}

function getReaderName(docGia) {
  if (!docGia) return '—'
  return `${docGia.hoLot || ''} ${docGia.ten || ''}`.trim() || '—'
}

async function loadFines() {
  loading.value = true
  try {
    const res = await fineApi.getList({
      page: filters.page,
      limit: filters.limit,
      tuKhoa: filters.tuKhoa.trim(),
      trangThai: filters.trangThai,
      loaiPhat: filters.loaiPhat,
    })
    fines.value = res.data?.danhSach || []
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
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách khoản phạt.')
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  filters.page = 1
  loadFines()
}

function resetFilters() {
  filters.tuKhoa = ''
  filters.trangThai = ''
  filters.loaiPhat = ''
  filters.page = 1
  loadFines()
}

async function openDetail(fine) {
  detailModal.fine = fine
  detailModal.show = true
  try {
    const res = await fineApi.getById(fine._id)
    if (res.data) detailModal.fine = res.data
  } catch {
    // Giữ dữ liệu hiện có nếu lỗi
  }
}

function openPayModal(fine) {
  payModal.fine = fine
  payModal.soTienThu = getRemaining(fine)
  payModal.ghiChuXuLy = ''
  payModal.errorMessage = ''
  payModal.show = true
}

async function handleSubmitPay() {
  payModal.errorMessage = ''
  const maxAmount = getRemaining(payModal.fine)
  const amount = Number(payModal.soTienThu)

  if (!amount || amount <= 0 || amount > maxAmount) {
    payModal.errorMessage = `Số tiền thu phải lớn hơn 0 và không vượt quá ${formatCurrency(maxAmount)}.`
    return
  }

  payModal.saving = true
  try {
    await fineApi.pay(payModal.fine._id, {
      soTienThu: amount,
      ghiChuXuLy: payModal.ghiChuXuLy.trim() || undefined,
    })
    toastStore.success(`Đã ghi nhận thu ${formatCurrency(amount)} thành công!`)
    payModal.show = false
    loadFines()
  } catch (err) {
    payModal.errorMessage = err.response?.data?.message || 'Ghi nhận thu tiền thất bại.'
  } finally {
    payModal.saving = false
  }
}

function openWaiveModal(fine) {
  confirmModal.action = 'waive'
  confirmModal.fine = fine
  confirmModal.title = 'Miễn Khoản phạt'
  confirmModal.message = `Bạn có chắc muốn miễn phần nợ còn lại (${formatCurrency(getRemaining(fine))}) cho khoản phạt ${fine.maKhoanPhat}?`
  confirmModal.confirmText = 'Xác nhận miễn phạt'
  confirmModal.confirmVariant = 'info'
  confirmModal.reasonLabel = 'Lý do miễn phạt'
  confirmModal.reasonPlaceholder = 'VD: Độc giả có giấy xác nhận nhập viện / hoàn cảnh đặc biệt...'
  confirmModal.show = true
}

function openCancelModal(fine) {
  if (!canCancelFine(fine)) return
  confirmModal.action = 'cancel'
  confirmModal.fine = fine
  confirmModal.title = 'Hủy Khoản phạt ghi nhận sai'
  confirmModal.message = `Bạn có chắc muốn hủy khoản phạt ${fine.maKhoanPhat} (${formatCurrency(fine.soTienPhat)})? Thao tác này sẽ ghi vào nhật ký hệ thống.`
  confirmModal.confirmText = 'Xác nhận hủy phạt'
  confirmModal.confirmVariant = 'danger'
  confirmModal.reasonLabel = 'Lý do hủy khoản phạt'
  confirmModal.reasonPlaceholder = 'VD: Thủ thư chọn nhầm tình trạng sách khi nhận trả...'
  confirmModal.show = true
}

async function handleConfirmAction(ghiChuXuLy) {
  if (!confirmModal.fine) return
  confirmModal.loading = true
  try {
    if (confirmModal.action === 'waive') {
      await fineApi.waive(confirmModal.fine._id, { ghiChuXuLy })
      toastStore.success('Đã miễn khoản phạt thành công!')
    } else if (confirmModal.action === 'cancel') {
      await fineApi.cancel(confirmModal.fine._id, { ghiChuXuLy })
      toastStore.success('Đã hủy khoản phạt thành công!')
    }
    confirmModal.show = false
    loadFines()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Thao tác thất bại.')
  } finally {
    confirmModal.loading = false
  }
}

onMounted(loadFines)
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Toolbar -->
    <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
      <InputSearch
        v-model="filters.tuKhoa"
        placeholder="Tìm theo mã phạt, lý do, ghi chú..."
        :loading="loading"
        @submit="handleSearch"
      />

      <select v-model="filters.trangThai" class="form-select filter-select" @change="handleSearch">
        <option value="">Tất cả trạng thái</option>
        <option value="CHUA_THANH_TOAN">Chưa thanh toán</option>
        <option value="THANH_TOAN_MOT_PHAN">Thanh toán một phần</option>
        <option value="DA_THANH_TOAN">Đã thanh toán</option>
        <option value="DUOC_MIEN">Được miễn phạt</option>
        <option value="DA_HUY">Đã hủy</option>
      </select>

      <select v-model="filters.loaiPhat" class="form-select filter-select" @change="handleSearch">
        <option value="">Tất cả loại phạt</option>
        <option value="TRA_TRE">Phạt trả trễ</option>
        <option value="HU_HONG">Bồi thường hư hỏng</option>
        <option value="MAT_SACH">Bồi thường mất sách</option>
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
        class="btn btn-refresh ms-auto"
        title="Làm mới danh sách"
        :disabled="loading"
        @click="loadFines"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>
    </div>

    <!-- Bảng Khoản phạt -->
    <div class="table-responsive">
      <table class="table table-bordered table-admin">
        <thead>
          <tr>
            <th class="text-center" style="width: 50px">STT</th>
            <th style="width: 110px">Mã phạt</th>
            <th>Độc giả</th>
            <th>Phiếu mượn & Sách</th>
            <th class="text-center" style="width: 150px">Loại phạt</th>
            <th class="text-end" style="width: 165px">Phạt / Đã thu / Còn nợ</th>
            <th class="text-center" style="width: 145px">Trạng thái</th>
            <th class="text-center" style="width: 155px">Tác vụ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && fines.length === 0">
            <td colspan="8" class="text-center py-4 text-muted">
              <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải danh sách khoản phạt...
            </td>
          </tr>

          <tr v-else-if="fines.length === 0">
            <td colspan="8" class="text-center py-5 text-muted">
              <i class="fas fa-file-invoice-dollar fa-2x opacity-50 d-block mb-2"></i>
              Không có khoản phạt nào phù hợp.
            </td>
          </tr>

          <tr v-for="(fine, idx) in fines" :key="fine._id">
            <td class="text-center tabular-nums">
              {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
            </td>
            <td class="fw-semibold tabular-nums">{{ fine.maKhoanPhat }}</td>
            <td>
              <div class="fw-semibold">{{ getReaderName(fine.docGiaId) }}</div>
              <small class="text-muted tabular-nums">{{ fine.docGiaId?.maDocGia || '—' }}</small>
            </td>
            <td>
              <div v-if="fine.phieuMuonId?._id" class="small">
                <RouterLink
                  :to="`/staff/loans/${fine.phieuMuonId._id}`"
                  class="fw-semibold text-decoration-none tabular-nums"
                >
                  {{ fine.phieuMuonId.maPhieuMuon }}
                </RouterLink>
              </div>
              <div class="small text-muted">
                {{ fine.chiTietSach?.tenSach || fine.lyDo || '—' }}
              </div>
            </td>
            <td class="text-center">
              <StatusBadge type="loaiPhat" :value="fine.loaiPhat" />
            </td>
            <td class="text-end tabular-nums small">
              <div>Tổng: <strong>{{ formatCurrency(fine.soTienPhat) }}</strong></div>
              <div class="text-success">Đã thu: {{ formatCurrency(fine.soTienDaThanhToan) }}</div>
              <div
                v-if="isActionable(fine)"
                class="fw-bold text-danger"
              >
                Còn nợ: {{ formatCurrency(getRemaining(fine)) }}
              </div>
            </td>
            <td class="text-center">
              <StatusBadge type="khoanPhat" :value="fine.trangThai" />
            </td>
            <td class="text-center">
              <div class="d-inline-flex gap-1">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-secondary"
                  title="Xem chi tiết khoản phạt"
                  @click="openDetail(fine)"
                >
                  <i class="fas fa-eye"></i>
                </button>

                <button
                  v-if="isActionable(fine)"
                  type="button"
                  class="btn btn-icon-sm btn-success"
                  title="Thu tiền phạt (toàn bộ / một phần)"
                  @click="openPayModal(fine)"
                >
                  <i class="fas fa-money-bill-wave"></i>
                </button>

                <button
                  v-if="isActionable(fine)"
                  type="button"
                  class="btn btn-icon-sm btn-info"
                  title="Miễn phạt"
                  @click="openWaiveModal(fine)"
                >
                  <i class="fas fa-hand-holding-heart"></i>
                </button>

                <button
                  v-if="canCancelFine(fine)"
                  type="button"
                  class="btn btn-icon-sm btn-danger"
                  title="Hủy khoản phạt ghi nhận sai"
                  @click="openCancelModal(fine)"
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
      @change-page="(p) => { filters.page = p; loadFines() }"
    />

    <!-- Modal Chi tiết khoản phạt -->
    <Teleport to="body">
      <div
        v-if="detailModal.show && detailModal.fine"
        class="modal-backdrop-custom"
        @click.self="detailModal.show = false"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-file-invoice-dollar text-primary me-2"></i>
              Chi tiết khoản phạt {{ detailModal.fine.maKhoanPhat }}
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              @click="detailModal.show = false"
            ></button>
          </div>

          <div class="dialog-body small">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <StatusBadge type="loaiPhat" :value="detailModal.fine.loaiPhat" />
              <StatusBadge type="khoanPhat" :value="detailModal.fine.trangThai" />
            </div>

            <div class="row g-2">
              <div class="col-6">
                <span class="text-muted">Độc giả:</span>
                <div class="fw-semibold">{{ getReaderName(detailModal.fine.docGiaId) }}</div>
              </div>
              <div class="col-6">
                <span class="text-muted">Ngày tạo:</span>
                <div class="tabular-nums">{{ formatDateTime(detailModal.fine.ngayTao) }}</div>
              </div>
              <div class="col-4">
                <span class="text-muted">Tổng tiền phạt:</span>
                <div class="fw-bold tabular-nums">{{ formatCurrency(detailModal.fine.soTienPhat) }}</div>
              </div>
              <div class="col-4">
                <span class="text-muted">Đã thanh toán:</span>
                <div class="fw-bold text-success tabular-nums">
                  {{ formatCurrency(detailModal.fine.soTienDaThanhToan) }}
                </div>
              </div>
              <div class="col-4">
                <span class="text-muted">Còn nợ:</span>
                <div class="fw-bold text-danger tabular-nums">
                  {{ formatCurrency(getRemaining(detailModal.fine)) }}
                </div>
              </div>
              <div class="col-12 border-top pt-2 mt-2">
                <span class="text-muted">Lý do phát sinh:</span>
                <div>{{ detailModal.fine.lyDo || '—' }}</div>
              </div>
              <div v-if="detailModal.fine.ghiChuXuLy" class="col-12">
                <span class="text-muted">Ghi chú xử lý:</span>
                <div>{{ detailModal.fine.ghiChuXuLy }}</div>
              </div>
            </div>
          </div>

          <div class="dialog-footer d-flex justify-content-end">
            <button
              type="button"
              class="btn btn-outline-secondary"
              @click="detailModal.show = false"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Modal Thu tiền phạt -->
    <Teleport to="body">
      <div
        v-if="payModal.show && payModal.fine"
        class="modal-backdrop-custom"
        @click.self="payModal.show = false"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-money-bill-wave text-success me-2"></i>Thu tiền phạt
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              :disabled="payModal.saving"
              @click="payModal.show = false"
            ></button>
          </div>

          <form @submit.prevent="handleSubmitPay" novalidate>
            <div class="dialog-body">
              <div class="p-2 bg-light rounded border small mb-3">
                <div class="fw-bold text-primary">
                  {{ payModal.fine.maKhoanPhat }} — {{ getReaderName(payModal.fine.docGiaId) }}
                </div>
                <div class="text-muted tabular-nums mt-1">
                  Số tiền còn nợ:
                  <strong class="text-danger">{{ formatCurrency(getRemaining(payModal.fine)) }}</strong>
                </div>
              </div>

              <div
                v-if="payModal.errorMessage"
                class="alert alert-danger py-2 px-3 small"
                role="alert"
              >
                <i class="fas fa-circle-exclamation me-1"></i>{{ payModal.errorMessage }}
              </div>

              <div class="mb-3">
                <label class="form-label">Số tiền thu (VNĐ) <span class="text-danger">*</span></label>
                <input
                  v-model.number="payModal.soTienThu"
                  type="number"
                  min="1000"
                  :max="getRemaining(payModal.fine)"
                  step="1000"
                  class="form-control"
                  :disabled="payModal.saving"
                />
                <div class="form-text">
                  Có thể nhập số nhỏ hơn để ghi nhận thanh toán một phần.
                </div>
              </div>

              <div class="mb-0">
                <label class="form-label">Ghi chú thu tiền</label>
                <textarea
                  v-model="payModal.ghiChuXuLy"
                  rows="2"
                  class="form-control"
                  placeholder="VD: Độc giả nộp tiền mặt tại quầy thư viện..."
                  :disabled="payModal.saving"
                ></textarea>
              </div>
            </div>

            <div class="dialog-footer d-flex justify-content-end gap-2">
              <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="payModal.saving"
                @click="payModal.show = false"
              >
                Hủy bỏ
              </button>
              <button type="submit" class="btn btn-success" :disabled="payModal.saving">
                <i
                  class="fas me-1"
                  :class="payModal.saving ? 'fa-spinner fa-spin' : 'fa-check'"
                ></i>
                {{ payModal.saving ? 'Đang xử lý...' : 'Xác nhận thu tiền' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- ConfirmModal Miễn phạt / Hủy phạt -->
    <ConfirmModal
      :show="confirmModal.show"
      :title="confirmModal.title"
      :message="confirmModal.message"
      :confirm-text="confirmModal.confirmText"
      :confirm-variant="confirmModal.confirmVariant"
      :require-reason="true"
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
  width: 195px;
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
