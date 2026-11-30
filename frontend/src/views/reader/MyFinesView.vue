<script setup>
import { onMounted, reactive, ref } from 'vue'
import { fineApi } from '@/api/fine.api'
import { useToastStore } from '@/stores/toast.store'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatCurrency, formatDateTime } from '@/utils/format'

const toastStore = useToastStore()

const fines = ref([])
const loading = ref(false)
const tongTienPhatChuaTra = ref(0)

const filters = reactive({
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

const detailModal = reactive({
  show: false,
  fine: null,
})

function getRemaining(fine) {
  if (typeof fine.soTienConNo === 'number') return fine.soTienConNo
  return Math.max(0, Number(fine.soTienPhat || 0) - Number(fine.soTienDaThanhToan || 0))
}

async function loadMyFines() {
  loading.value = true
  try {
    const res = await fineApi.getMyFines({
      page: filters.page,
      limit: filters.limit,
      trangThai: filters.trangThai,
      loaiPhat: filters.loaiPhat,
    })
    fines.value = res.data?.danhSach || []
    tongTienPhatChuaTra.value = Number(res.data?.tongTienPhatChuaTra || 0)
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

function handleFilterChange() {
  filters.page = 1
  loadMyFines()
}

onMounted(loadMyFines)
</script>

<template>
  <div>
    <h1 class="h4 fw-bold mb-3">
      <i class="fas fa-file-invoice-dollar text-primary me-2"></i>Khoản phạt của tôi
    </h1>

    <!-- Banner tổng nợ phạt -->
    <div
      class="alert d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"
      :class="tongTienPhatChuaTra > 0 ? 'alert-danger' : 'alert-success'"
    >
      <div>
        <template v-if="tongTienPhatChuaTra > 0">
          <i class="fas fa-circle-exclamation me-2"></i>
          Tổng tiền phạt chưa thanh toán:
          <strong class="fs-5 ms-1 tabular-nums">{{ formatCurrency(tongTienPhatChuaTra) }}</strong>
          <div class="small mt-1">
            Vui lòng đến quầy thủ thư để thanh toán khoản phạt và mở lại quyền mượn sách mới.
          </div>
        </template>
        <template v-else>
          <i class="fas fa-circle-check me-2"></i>
          <strong>Bạn không có khoản phạt nào chưa thanh toán.</strong>
        </template>
      </div>
    </div>

    <!-- Bộ lọc -->
    <div class="admin-card overflow-hidden">
      <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
        <select
          v-model="filters.trangThai"
          class="form-select"
          style="width: 200px"
          @change="handleFilterChange"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="CHUA_THANH_TOAN">Chưa thanh toán</option>
          <option value="THANH_TOAN_MOT_PHAN">Thanh toán một phần</option>
          <option value="DA_THANH_TOAN">Đã thanh toán</option>
          <option value="DUOC_MIEN">Được miễn phạt</option>
          <option value="DA_HUY">Đã hủy</option>
        </select>

        <select
          v-model="filters.loaiPhat"
          class="form-select"
          style="width: 200px"
          @change="handleFilterChange"
        >
          <option value="">Tất cả loại phạt</option>
          <option value="TRA_TRE">Phạt trả trễ</option>
          <option value="HU_HONG">Bồi thường hư hỏng</option>
          <option value="MAT_SACH">Bồi thường mất sách</option>
        </select>

        <button
          type="button"
          class="btn btn-refresh ms-auto"
          title="Làm mới"
          :disabled="loading"
          @click="loadMyFines"
        >
          <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
        </button>
      </div>

      <div class="table-responsive">
        <table class="table table-bordered table-admin">
          <thead>
            <tr>
              <th class="text-center" style="width: 50px">STT</th>
              <th style="width: 115px">Mã phạt</th>
              <th>Phiếu mượn & Nội dung</th>
              <th class="text-center" style="width: 150px">Loại phạt</th>
              <th class="text-end" style="width: 120px">Tiền phạt</th>
              <th class="text-end" style="width: 120px">Đã nộp</th>
              <th class="text-end" style="width: 120px">Còn nợ</th>
              <th class="text-center" style="width: 145px">Trạng thái</th>
              <th class="text-center" style="width: 75px">Xem</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && fines.length === 0">
              <td colspan="9" class="text-center py-4 text-muted">
                <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải dữ liệu...
              </td>
            </tr>

            <tr v-else-if="fines.length === 0">
              <td colspan="9" class="text-center py-5 text-muted">
                Không có khoản phạt nào.
              </td>
            </tr>

            <tr v-for="(fine, idx) in fines" :key="fine._id">
              <td class="text-center tabular-nums">
                {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
              </td>
              <td class="fw-semibold tabular-nums">{{ fine.maKhoanPhat }}</td>
              <td class="small">
                <div class="fw-semibold tabular-nums">
                  {{ fine.phieuMuonId?.maPhieuMuon || '—' }}
                </div>
                <div class="text-muted">{{ fine.chiTietSach?.tenSach || fine.lyDo || '—' }}</div>
              </td>
              <td class="text-center">
                <StatusBadge type="loaiPhat" :value="fine.loaiPhat" />
              </td>
              <td class="text-end tabular-nums fw-medium">{{ formatCurrency(fine.soTienPhat) }}</td>
              <td class="text-end tabular-nums text-success">
                {{ formatCurrency(fine.soTienDaThanhToan) }}
              </td>
              <td
                class="text-end tabular-nums fw-bold"
                :class="getRemaining(fine) > 0 ? 'text-danger' : 'text-muted'"
              >
                {{ formatCurrency(getRemaining(fine)) }}
              </td>
              <td class="text-center">
                <StatusBadge type="khoanPhat" :value="fine.trangThai" />
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-info"
                  title="Xem chi tiết khoản phạt"
                  @click="detailModal.fine = fine; detailModal.show = true"
                >
                  <i class="fas fa-eye"></i>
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
        @change-page="(p) => { filters.page = p; loadMyFines() }"
      />
    </div>

    <!-- Modal Chi tiết khoản phạt -->
    <Teleport to="body">
      <div
        v-if="detailModal.show && detailModal.fine"
        class="modal-backdrop-custom"
        @click.self="detailModal.show = false"
      >
        <div class="form-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="dialog-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">Chi tiết khoản phạt {{ detailModal.fine.maKhoanPhat }}</h5>
            <button
              type="button"
              class="btn-close"
              aria-label="Đóng"
              @click="detailModal.show = false"
            ></button>
          </div>

          <div class="dialog-body small">
            <div class="d-flex justify-content-between mb-3">
              <StatusBadge type="loaiPhat" :value="detailModal.fine.loaiPhat" />
              <StatusBadge type="khoanPhat" :value="detailModal.fine.trangThai" />
            </div>
            <div class="mb-2">
              <span class="text-muted">Ngày phát sinh:</span>
              <span class="ms-1 tabular-nums">{{ formatDateTime(detailModal.fine.ngayTao) }}</span>
            </div>
            <div class="mb-2">
              <span class="text-muted">Lý do:</span>
              <div class="fw-medium">{{ detailModal.fine.lyDo || '—' }}</div>
            </div>
            <div v-if="detailModal.fine.ghiChuXuLy" class="mb-0">
              <span class="text-muted">Ghi chú xử lý từ thủ thư:</span>
              <div class="fw-medium">{{ detailModal.fine.ghiChuXuLy }}</div>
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
