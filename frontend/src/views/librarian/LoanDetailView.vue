<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { loanApi } from '@/api/loan.api'
import { systemApi } from '@/api/system.api'
import { useToastStore } from '@/stores/toast.store'
import StatusBadge from '@/components/StatusBadge.vue'
import ConfirmModal from '@/components/ConfirmModal.vue'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format'

const route = useRoute()
const toastStore = useToastStore()

const loan = ref(null)
const fines = ref([])
const loading = ref(false)
const settings = reactive({
  soLanGiaHanToiDa: 1,
  soNgayGiaHanMoiLan: 7,
})

// State trả sách từng phần (BR-08): map chiTietMuonId -> { selected, tinhTrangKhiTra, moTaHuHong, soTienBoiThuong }
const returnMap = reactive({})
const returnNote = ref('')
const returning = ref(false)

// Modal Gia hạn 1 cuốn sách
const extendModal = reactive({
  show: false,
  item: null,
  soNgayGiaHan: 7,
  lyDo: '',
  saving: false,
  errorMessage: '',
})

// Modal Hủy phiếu mượn
const cancelModal = reactive({
  show: false,
  loading: false,
})

const items = computed(() => (Array.isArray(loan.value?.chiTietMuon) ? loan.value.chiTietMuon : []))

const returnableItems = computed(() =>
  items.value.filter((item) => ['DANG_MUON', 'QUA_HAN'].includes(item.trangThai))
)

const selectedReturnItems = computed(() =>
  returnableItems.value.filter((item) => returnMap[item._id]?.selected)
)

const allReturnableSelected = computed(
  () =>
    returnableItems.value.length > 0 &&
    selectedReturnItems.value.length === returnableItems.value.length
)

const canCancelLoan = computed(() => {
  if (!loan.value || loan.value.trangThai !== 'DANG_MO') return false
  return items.value.length > 0 && items.value.every((i) => ['DANG_MUON', 'QUA_HAN'].includes(i.trangThai))
})

function initReturnMap() {
  Object.keys(returnMap).forEach((k) => delete returnMap[k])
  items.value.forEach((item) => {
    if (['DANG_MUON', 'QUA_HAN'].includes(item.trangThai)) {
      returnMap[item._id] = {
        selected: false,
        tinhTrangKhiTra: 'NGUYEN_VEN',
        moTaHuHong: '',
        soTienBoiThuong: '',
      }
    }
  })
}

function toggleSelectAll(event) {
  const checked = event.target.checked
  returnableItems.value.forEach((item) => {
    if (returnMap[item._id]) {
      returnMap[item._id].selected = checked
    }
  })
}

function clearSelection() {
  returnableItems.value.forEach((item) => {
    if (returnMap[item._id]) {
      returnMap[item._id].selected = false
    }
  })
  returnNote.value = ''
}

function getReaderName(docGia) {
  if (!docGia) return '—'
  return `${docGia.hoLot || ''} ${docGia.ten || ''}`.trim() || '—'
}

function canExtendItem(item) {
  if (!loan.value || loan.value.trangThai !== 'DANG_MO') return false
  if (item.trangThai !== 'DANG_MUON') return false
  const used = Array.isArray(item.lichSuGiaHan) ? item.lichSuGiaHan.length : Number(item.soLanGiaHan || 0)
  return used < settings.soLanGiaHanToiDa
}

async function loadSettings() {
  try {
    const res = await systemApi.getSettings()
    if (res.data) {
      settings.soLanGiaHanToiDa = Number(res.data.soLanGiaHanToiDa ?? 1)
      settings.soNgayGiaHanMoiLan = Number(res.data.soNgayGiaHanMoiLan || 7)
    }
  } catch {
    // Giữ giá trị mặc định
  }
}

async function loadLoan() {
  loading.value = true
  try {
    const res = await loanApi.getById(route.params.id)
    const data = res.data
    loan.value = data?.phieuMuon || data
    fines.value = Array.isArray(data?.danhSachKhoanPhat) ? data.danhSachKhoanPhat : []
    initReturnMap()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải chi tiết phiếu mượn.')
  } finally {
    loading.value = false
  }
}

async function handleReturnBooks() {
  if (selectedReturnItems.value.length === 0) return

  // Kiểm tra mô tả hư hỏng bắt buộc khi chọn HU_HONG_NHE / HU_HONG_NANG
  for (const item of selectedReturnItems.value) {
    const cfg = returnMap[item._id]
    if (
      ['HU_HONG_NHE', 'HU_HONG_NANG'].includes(cfg.tinhTrangKhiTra) &&
      !cfg.moTaHuHong.trim()
    ) {
      toastStore.warning(`Vui lòng nhập mô tả hư hỏng cho cuốn "${item.tenSach}".`)
      return
    }
  }

  returning.value = true
  try {
    const danhSachTra = selectedReturnItems.value.map((item) => {
      const cfg = returnMap[item._id]
      const entry = {
        chiTietMuonId: item._id,
        tinhTrangKhiTra: cfg.tinhTrangKhiTra,
      }
      if (cfg.moTaHuHong.trim()) {
        entry.moTaHuHong = cfg.moTaHuHong.trim()
      }
      if (
        ['HU_HONG_NANG', 'MAT'].includes(cfg.tinhTrangKhiTra) &&
        cfg.soTienBoiThuong !== '' &&
        cfg.soTienBoiThuong !== null
      ) {
        entry.soTienBoiThuong = Number(cfg.soTienBoiThuong)
      }
      return entry
    })

    await loanApi.returnBooks(loan.value._id, {
      ghiChu: returnNote.value.trim() || undefined,
      danhSachTra,
    })

    toastStore.success(`Đã xác nhận nhận trả ${danhSachTra.length} cuốn sách!`)
    returnNote.value = ''
    await loadLoan()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Xác nhận trả sách thất bại.')
  } finally {
    returning.value = false
  }
}

function openExtendModal(item) {
  extendModal.item = item
  extendModal.soNgayGiaHan = settings.soNgayGiaHanMoiLan || 7
  extendModal.lyDo = ''
  extendModal.errorMessage = ''
  extendModal.show = true
}

async function handleSubmitExtend() {
  extendModal.errorMessage = ''
  if (Number(extendModal.soNgayGiaHan) <= 0) {
    extendModal.errorMessage = 'Số ngày gia hạn phải lớn hơn 0.'
    return
  }
  if (!extendModal.lyDo.trim()) {
    extendModal.errorMessage = 'Vui lòng nhập lý do gia hạn.'
    return
  }

  extendModal.saving = true
  try {
    await loanApi.extendBook(loan.value._id, {
      chiTietMuonId: extendModal.item._id,
      soNgayGiaHan: Number(extendModal.soNgayGiaHan),
      lyDo: extendModal.lyDo.trim(),
    })
    toastStore.success('Gia hạn mượn sách thành công!')
    extendModal.show = false
    await loadLoan()
  } catch (err) {
    extendModal.errorMessage = err.response?.data?.message || 'Gia hạn thất bại.'
  } finally {
    extendModal.saving = false
  }
}

async function handleCancelLoan(lyDoHuy) {
  cancelModal.loading = true
  try {
    await loanApi.cancel(loan.value._id, { lyDoHuy })
    toastStore.success('Đã hủy phiếu mượn và hoàn lại tồn kho sách.')
    cancelModal.show = false
    await loadLoan()
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể hủy phiếu mượn.')
  } finally {
    cancelModal.loading = false
  }
}

onMounted(() => {
  loadSettings()
  loadLoan()
})
</script>

<template>
  <div>
    <div v-if="loading && !loan" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tải chi tiết phiếu mượn...</div>
    </div>

    <template v-else-if="loan">
      <!-- Khối 1: Thông tin chung phiếu mượn -->
      <div class="admin-card p-3 mb-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom">
          <div class="d-flex align-items-center gap-2">
            <h2 class="h5 fw-bold mb-0 tabular-nums">Phiếu {{ loan.maPhieuMuon }}</h2>
            <StatusBadge type="phieuMuon" :value="loan.trangThai" />
          </div>

          <div class="d-flex gap-2">
            <RouterLink to="/staff/loans" class="btn btn-sm btn-outline-secondary">
              <i class="fas fa-arrow-left me-1"></i>Quay lại danh sách
            </RouterLink>

            <button
              v-if="canCancelLoan"
              type="button"
              class="btn btn-sm btn-danger"
              @click="cancelModal.show = true"
            >
              <i class="fas fa-ban me-1"></i>Hủy phiếu mượn
            </button>
          </div>
        </div>

        <div class="row g-3 small">
          <div class="col-md-4">
            <div class="text-muted">Độc giả</div>
            <div class="fw-bold text-primary">{{ getReaderName(loan.docGiaId) }}</div>
            <div class="text-muted tabular-nums">
              {{ loan.maDocGia || loan.docGiaId?.maDocGia || '—' }}
              <template v-if="loan.docGiaId?.dienThoai"> · {{ loan.docGiaId.dienThoai }}</template>
            </div>
          </div>

          <div class="col-md-4">
            <div class="text-muted">Ngày mượn / Nhân viên lập</div>
            <div class="fw-semibold tabular-nums">{{ formatDateTime(loan.ngayMuon) }}</div>
            <div class="text-muted">
              {{ loan.nhanVienLapId?.hoTenNV || loan.nhanVienLapId?.msnv || '—' }}
            </div>
          </div>

          <div class="col-md-4">
            <div class="text-muted">Ghi chú</div>
            <div>{{ loan.ghiChu || '—' }}</div>
            <div v-if="loan.trangThai === 'DA_HUY' && loan.lyDoHuy" class="text-danger mt-1">
              <strong>Lý do hủy:</strong> {{ loan.lyDoHuy }}
            </div>
          </div>
        </div>
      </div>

      <!-- Khối 2: Bảng chi tiết các cuốn sách & Trả sách từng phần (BR-08) -->
      <div class="admin-card overflow-hidden mb-3">
        <div class="p-3 border-bottom bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h3 class="h6 fw-bold mb-0">
            <i class="fas fa-books text-primary me-2"></i>Danh sách sách mượn ({{ items.length }} cuốn)
          </h3>
          <span v-if="returnableItems.length > 0" class="small text-muted">
            Tích chọn 1 hoặc nhiều cuốn để xác nhận <strong>Trả sách từng phần / toàn phần</strong>
          </span>
        </div>

        <div class="table-responsive">
          <table class="table table-bordered table-admin mb-0">
            <thead>
              <tr>
                <th class="text-center" style="width: 44px">
                  <input
                    v-if="returnableItems.length > 0"
                    type="checkbox"
                    class="form-check-input"
                    :checked="allReturnableSelected"
                    title="Chọn tất cả cuốn đang mượn"
                    @change="toggleSelectAll"
                  />
                </th>
                <th>Đầu sách</th>
                <th class="text-center" style="width: 115px">Hạn trả</th>
                <th class="text-center" style="width: 115px">Ngày trả</th>
                <th class="text-center" style="width: 140px">Trạng thái</th>
                <th style="min-width: 260px">Xử lý trả sách / Gia hạn</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in items"
                :key="item._id"
                :class="{
                  'row-selected': returnMap[item._id]?.selected,
                  'row-overdue': item.trangThai === 'QUA_HAN' && !returnMap[item._id]?.selected,
                }"
              >
                <td class="text-center">
                  <input
                    v-if="returnMap[item._id]"
                    v-model="returnMap[item._id].selected"
                    type="checkbox"
                    class="form-check-input"
                  />
                  <i v-else class="fas fa-check text-success small"></i>
                </td>

                <td>
                  <div class="fw-semibold text-primary">{{ item.tenSach }}</div>
                  <small class="text-muted tabular-nums">
                    {{ item.maSach }}
                    <template v-if="item.lichSuGiaHan?.length">
                      · Đã gia hạn {{ item.lichSuGiaHan.length }} lần
                    </template>
                  </small>
                </td>

                <td
                  class="text-center tabular-nums"
                  :class="{ 'fw-bold text-danger': item.trangThai === 'QUA_HAN' }"
                >
                  {{ formatDate(item.hanTra) }}
                </td>

                <td class="text-center tabular-nums">
                  {{ formatDate(item.ngayTraThucTe) }}
                </td>

                <td class="text-center">
                  <StatusBadge type="chiTietMuon" :value="item.trangThai" />
                  <div v-if="item.tinhTrangKhiTra" class="small text-muted mt-1">
                    <StatusBadge type="tinhTrangKhiTra" :value="item.tinhTrangKhiTra" />
                  </div>
                </td>

                <td>
                  <!-- Nếu đang được tích chọn để trả -->
                  <div v-if="returnMap[item._id]?.selected" class="d-flex flex-column gap-2">
                    <select
                      v-model="returnMap[item._id].tinhTrangKhiTra"
                      class="form-select form-select-sm"
                    >
                      <option value="NGUYEN_VEN">Nguyên vẹn</option>
                      <option value="HU_HONG_NHE">Hư hỏng nhẹ (vẫn lưu thông)</option>
                      <option value="HU_HONG_NANG">Hư hỏng nặng (không lưu thông)</option>
                      <option value="MAT">Mất sách</option>
                    </select>

                    <input
                      v-if="
                        ['HU_HONG_NHE', 'HU_HONG_NANG', 'MAT'].includes(
                          returnMap[item._id].tinhTrangKhiTra
                        )
                      "
                      v-model="returnMap[item._id].moTaHuHong"
                      type="text"
                      class="form-control form-control-sm"
                      :placeholder="
                        returnMap[item._id].tinhTrangKhiTra === 'MAT'
                          ? 'Ghi chú mất sách (tùy chọn)'
                          : 'Mô tả hư hỏng (bắt buộc)...'
                      "
                    />

                    <input
                      v-if="['HU_HONG_NANG', 'MAT'].includes(returnMap[item._id].tinhTrangKhiTra)"
                      v-model="returnMap[item._id].soTienBoiThuong"
                      type="number"
                      min="0"
                      step="1000"
                      class="form-control form-control-sm"
                      placeholder="Tiền bồi thường VNĐ (để trống = theo cấu hình)"
                    />
                  </div>

                  <!-- Nếu chưa tích chọn & còn đang mượn -->
                  <div v-else-if="returnMap[item._id]" class="d-flex align-items-center gap-2">
                    <button
                      v-if="canExtendItem(item)"
                      type="button"
                      class="btn btn-sm btn-warning"
                      @click="openExtendModal(item)"
                    >
                      <i class="fas fa-calendar-plus me-1"></i>Gia hạn
                    </button>
                    <span v-else class="small text-muted">
                      {{
                        item.trangThai === 'QUA_HAN'
                          ? 'Đã quá hạn — cần nhận trả'
                          : 'Đã hết lượt gia hạn'
                      }}
                    </span>
                  </div>

                  <!-- Đã xử lý xong -->
                  <div v-else class="small text-muted">
                    {{ item.moTaHuHong || 'Đã hoàn tất xử lý' }}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Thanh xác nhận trả nổi ở chân bảng -->
        <div
          v-if="selectedReturnItems.length > 0"
          class="p-3 border-top bg-light d-flex flex-wrap align-items-center gap-2"
        >
          <span class="fw-semibold text-primary">
            <i class="fas fa-check-square me-1"></i>Đã chọn {{ selectedReturnItems.length }} cuốn
          </span>

          <input
            v-model="returnNote"
            type="text"
            class="form-control form-control-sm flex-grow-1"
            style="max-width: 340px"
            placeholder="Ghi chú lượt nhận trả (tùy chọn)..."
            :disabled="returning"
          />

          <div class="ms-auto d-flex gap-2">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              :disabled="returning"
              @click="clearSelection"
            >
              Bỏ chọn tất cả
            </button>
            <button
              type="button"
              class="btn btn-sm btn-success"
              :disabled="returning"
              @click="handleReturnBooks"
            >
              <i class="fas me-1" :class="returning ? 'fa-spinner fa-spin' : 'fa-check-double'"></i>
              {{
                returning
                  ? 'Đang xử lý...'
                  : `Xác nhận trả ${selectedReturnItems.length} cuốn sách`
              }}
            </button>
          </div>
        </div>
      </div>

      <!-- Khối 3: Khoản phạt phát sinh từ phiếu này (nếu có) -->
      <div v-if="fines.length > 0" class="admin-card overflow-hidden">
        <div class="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
          <h3 class="h6 fw-bold mb-0 text-danger">
            <i class="fas fa-file-invoice-dollar me-2"></i>Khoản phạt phát sinh ({{ fines.length }})
          </h3>
          <RouterLink to="/staff/fines" class="btn btn-sm btn-outline-primary">
            Đến trang Quản lý Khoản phạt
          </RouterLink>
        </div>

        <div class="table-responsive">
          <table class="table table-sm table-bordered table-admin mb-0">
            <thead>
              <tr>
                <th>Mã phạt</th>
                <th>Loại phạt</th>
                <th class="text-end">Tiền phạt</th>
                <th class="text-end">Đã thu</th>
                <th class="text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fine in fines" :key="fine._id">
                <td class="fw-semibold tabular-nums">{{ fine.maKhoanPhat }}</td>
                <td><StatusBadge type="loaiPhat" :value="fine.loaiPhat" /></td>
                <td class="text-end tabular-nums fw-semibold">
                  {{ formatCurrency(fine.soTienPhat) }}
                </td>
                <td class="text-end tabular-nums text-success">
                  {{ formatCurrency(fine.soTienDaThanhToan) }}
                </td>
                <td class="text-center">
                  <StatusBadge type="khoanPhat" :value="fine.trangThai" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

    <!-- Modal Gia hạn -->
    <Teleport to="body">
      <div
        v-if="extendModal.show && extendModal.item"
        class="modal-backdrop-custom"
        @click.self="extendModal.show = false"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-calendar-plus text-warning me-2"></i>Gia hạn mượn sách
            </h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              :disabled="extendModal.saving"
              @click="extendModal.show = false"
            ></button>
          </div>

          <form @submit.prevent="handleSubmitExtend" novalidate>
            <div class="dialog-body">
              <div class="p-2 bg-light rounded border small mb-3">
                <div class="fw-bold text-primary">{{ extendModal.item.tenSach }}</div>
                <div class="text-muted tabular-nums">
                  Hạn trả hiện tại: <strong>{{ formatDate(extendModal.item.hanTra) }}</strong>
                </div>
              </div>

              <div
                v-if="extendModal.errorMessage"
                class="alert alert-danger py-2 px-3 small"
                role="alert"
              >
                <i class="fas fa-circle-exclamation me-1"></i>{{ extendModal.errorMessage }}
              </div>

              <div class="mb-3">
                <label class="form-label">Số ngày gia hạn thêm <span class="text-danger">*</span></label>
                <input
                  v-model.number="extendModal.soNgayGiaHan"
                  type="number"
                  min="1"
                  max="60"
                  class="form-control"
                  :disabled="extendModal.saving"
                />
              </div>

              <div class="mb-0">
                <label class="form-label">Lý do gia hạn <span class="text-danger">*</span></label>
                <textarea
                  v-model="extendModal.lyDo"
                  rows="3"
                  class="form-control"
                  placeholder="VD: Độc giả xin gia hạn thêm để ôn thi cuối kỳ..."
                  :disabled="extendModal.saving"
                ></textarea>
              </div>
            </div>

            <div class="dialog-footer d-flex justify-content-end gap-2">
              <button
                type="button"
                class="btn btn-outline-secondary"
                :disabled="extendModal.saving"
                @click="extendModal.show = false"
              >
                Hủy bỏ
              </button>
              <button type="submit" class="btn btn-warning" :disabled="extendModal.saving">
                <i
                  class="fas me-1"
                  :class="extendModal.saving ? 'fa-spinner fa-spin' : 'fa-check'"
                ></i>
                {{ extendModal.saving ? 'Đang gia hạn...' : 'Xác nhận gia hạn' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Confirm Modal Hủy phiếu mượn -->
    <ConfirmModal
      :show="cancelModal.show"
      title="Hủy Phiếu mượn"
      :message="
        loan
          ? `Bạn có chắc muốn hủy phiếu mượn ${loan.maPhieuMuon}? Hệ thống sẽ hoàn lại toàn bộ số lượng khả dụng cho các đầu sách trong phiếu.`
          : ''
      "
      confirm-text="Hủy phiếu mượn"
      confirm-variant="danger"
      :require-reason="true"
      reason-label="Lý do hủy phiếu"
      reason-placeholder="VD: Thủ thư chọn nhầm mã độc giả khi lập phiếu..."
      :loading="cancelModal.loading"
      @confirm="handleCancelLoan"
      @cancel="cancelModal.show = false"
    />
  </div>
</template>

<style scoped>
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
  max-width: 460px;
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
