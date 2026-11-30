<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { loanApi } from '@/api/loan.api'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatCurrency, formatDate } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const toastStore = useToastStore()

const activeTab = ref(route.query.tab === 'overdue' ? 'overdue' : 'loans')

// Tab 1: Danh sách phiếu mượn
const loans = ref([])
const loadingLoans = ref(false)
const loanFilters = reactive({
  tuKhoa: '',
  trangThai: '',
  coSachQuaHan: false,
  tuNgay: '',
  denNgay: '',
  page: 1,
  limit: 10,
})
const loanPagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

// Tab 2: Sách đang quá hạn
const overdueItems = ref([])
const loadingOverdue = ref(false)
const overdueFilters = reactive({
  page: 1,
  limit: 10,
})
const overduePagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

const hasLoanFilters = computed(() =>
  Boolean(
    loanFilters.tuKhoa.trim() ||
      loanFilters.trangThai ||
      loanFilters.coSachQuaHan ||
      loanFilters.tuNgay ||
      loanFilters.denNgay
  )
)

watch(
  () => route.query.tab,
  (tab) => {
    if (tab === 'overdue') activeTab.value = 'overdue'
    else if (tab === 'loans') activeTab.value = 'loans'
  }
)

function switchTab(tab) {
  activeTab.value = tab
  router.replace({ query: tab === 'overdue' ? { tab: 'overdue' } : {} })
  if (tab === 'loans') loadLoans()
  else loadOverdueItems()
}

async function loadLoans() {
  loadingLoans.value = true
  try {
    const params = {
      page: loanFilters.page,
      limit: loanFilters.limit,
      tuKhoa: loanFilters.tuKhoa.trim(),
      trangThai: loanFilters.trangThai,
      tuNgay: loanFilters.tuNgay,
      denNgay: loanFilters.denNgay,
    }
    if (loanFilters.coSachQuaHan) {
      params.coSachQuaHan = 'true'
    }
    const res = await loanApi.getList(params)
    loans.value = res.data?.danhSach || []
    Object.assign(
      loanPagination,
      res.data?.phanTrang || {
        page: 1,
        limit: loanFilters.limit,
        totalItems: 0,
        totalPages: 1,
      }
    )
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách phiếu mượn.')
  } finally {
    loadingLoans.value = false
  }
}

async function loadOverdueItems() {
  loadingOverdue.value = true
  try {
    const res = await loanApi.getOverdueItems({
      page: overdueFilters.page,
      limit: overdueFilters.limit,
    })
    overdueItems.value = res.data?.danhSach || []
    Object.assign(
      overduePagination,
      res.data?.phanTrang || {
        page: 1,
        limit: overdueFilters.limit,
        totalItems: 0,
        totalPages: 1,
      }
    )
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách sách quá hạn.')
  } finally {
    loadingOverdue.value = false
  }
}

function handleLoanSearch() {
  loanFilters.page = 1
  loadLoans()
}

function resetLoanFilters() {
  loanFilters.tuKhoa = ''
  loanFilters.trangThai = ''
  loanFilters.coSachQuaHan = false
  loanFilters.tuNgay = ''
  loanFilters.denNgay = ''
  loanFilters.page = 1
  loadLoans()
}

function getReaderName(docGia) {
  if (!docGia) return '—'
  if (docGia.hoTen) return docGia.hoTen
  return `${docGia.hoLot || ''} ${docGia.ten || ''}`.trim() || '—'
}

function getLoanSummary(loan) {
  const items = Array.isArray(loan.chiTietMuon) ? loan.chiTietMuon : []
  const total = items.length
  const active = items.filter((i) => ['DANG_MUON', 'QUA_HAN'].includes(i.trangThai)).length
  const overdue = items.filter((i) => i.trangThai === 'QUA_HAN').length
  const returned = total - active
  return { total, active, overdue, returned }
}

onMounted(() => {
  loadLoans()
  loadOverdueItems()
})
</script>

<template>
  <div class="admin-card overflow-hidden">
    <!-- Thanh Tab nội bộ (hiệu ứng Active rõ ràng) -->
    <div class="loan-tabs d-flex flex-wrap align-items-center justify-content-between border-bottom bg-light px-3 pt-2">
      <div class="d-flex gap-1">
        <button
          type="button"
          class="loan-tab-btn"
          :class="{ 'is-active': activeTab === 'loans' }"
          @click="switchTab('loans')"
        >
          <i class="fas fa-file-lines me-1"></i>Danh sách phiếu mượn
          <span class="badge bg-secondary ms-1 tabular-nums">{{ loanPagination.totalItems }}</span>
        </button>

        <button
          type="button"
          class="loan-tab-btn"
          :class="{ 'is-active': activeTab === 'overdue' }"
          @click="switchTab('overdue')"
        >
          <i class="fas fa-clock me-1"></i>Sách đang quá hạn
          <span
            class="badge ms-1 tabular-nums"
            :class="overduePagination.totalItems > 0 ? 'bg-danger' : 'bg-secondary'"
          >
            {{ overduePagination.totalItems }}
          </span>
        </button>
      </div>

      <div class="pb-2">
        <RouterLink to="/staff/loans/create" class="btn btn-sm btn-primary">
          <i class="fas fa-plus me-1"></i>Lập phiếu mượn
        </RouterLink>
      </div>
    </div>

    <!-- TAB 1: DANH SÁCH PHIẾU MƯỢN -->
    <template v-if="activeTab === 'loans'">
      <div class="p-3 border-bottom bg-white d-flex flex-wrap align-items-center gap-2">
        <InputSearch
          v-model="loanFilters.tuKhoa"
          placeholder="Tìm mã phiếu, mã ĐG, mã/tên sách..."
          :loading="loadingLoans"
          @submit="handleLoanSearch"
        />

        <select
          v-model="loanFilters.trangThai"
          class="form-select filter-select"
          @change="handleLoanSearch"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="DANG_MO">Đang mở (Đang mượn)</option>
          <option value="HOAN_TAT">Đã hoàn tất</option>
          <option value="DA_HUY">Đã hủy</option>
        </select>

        <input
          v-model="loanFilters.tuNgay"
          type="date"
          class="form-control filter-date"
          title="Từ ngày mượn"
          @change="handleLoanSearch"
        />
        <input
          v-model="loanFilters.denNgay"
          type="date"
          class="form-control filter-date"
          title="Đến ngày mượn"
          @change="handleLoanSearch"
        />

        <div class="form-check ms-1 mb-0">
          <input
            id="chkOverdueLoans"
            v-model="loanFilters.coSachQuaHan"
            type="checkbox"
            class="form-check-input"
            @change="handleLoanSearch"
          />
          <label for="chkOverdueLoans" class="form-check-label small user-select-none">
            Có sách quá hạn
          </label>
        </div>

        <button
          v-if="hasLoanFilters"
          type="button"
          class="btn btn-sm btn-outline-secondary"
          @click="resetLoanFilters"
        >
          <i class="fas fa-filter-circle-xmark me-1"></i>Đặt lại
        </button>

        <button
          type="button"
          class="btn btn-refresh ms-auto"
          title="Làm mới danh sách"
          :disabled="loadingLoans"
          @click="loadLoans"
        >
          <i class="fas fa-rotate-right" :class="{ 'fa-spin': loadingLoans }"></i>
        </button>
      </div>

      <div class="table-responsive">
        <table class="table table-bordered table-admin">
          <thead>
            <tr>
              <th class="text-center" style="width: 50px">STT</th>
              <th style="width: 115px">Mã phiếu</th>
              <th>Độc giả</th>
              <th class="text-center" style="width: 115px">Ngày mượn</th>
              <th class="text-center" style="width: 175px">Tiến độ trả sách</th>
              <th class="text-center" style="width: 130px">Trạng thái</th>
              <th class="text-center" style="width: 115px">Tác vụ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loadingLoans && loans.length === 0">
              <td colspan="7" class="text-center py-4 text-muted">
                <i class="fas fa-spinner fa-spin me-2 text-primary"></i>Đang tải danh sách phiếu mượn...
              </td>
            </tr>

            <tr v-else-if="loans.length === 0">
              <td colspan="7" class="text-center py-5 text-muted">
                <i class="fas fa-file-lines fa-2x opacity-50 d-block mb-2"></i>
                Không tìm thấy phiếu mượn nào phù hợp.
              </td>
            </tr>

            <tr
              v-for="(loan, idx) in loans"
              :key="loan._id"
              :class="{ 'row-overdue': getLoanSummary(loan).overdue > 0 }"
            >
              <td class="text-center tabular-nums">
                {{ (loanPagination.page - 1) * loanPagination.limit + idx + 1 }}
              </td>
              <td class="fw-bold tabular-nums">
                <RouterLink :to="`/staff/loans/${loan._id}`" class="text-decoration-none">
                  {{ loan.maPhieuMuon }}
                </RouterLink>
              </td>
              <td>
                <div class="fw-semibold">{{ getReaderName(loan.docGiaId) }}</div>
                <small class="text-muted tabular-nums">
                  {{ loan.maDocGia || loan.docGiaId?.maDocGia || '—' }}
                  <template v-if="loan.docGiaId?.dienThoai">
                    · {{ loan.docGiaId.dienThoai }}
                  </template>
                </small>
              </td>
              <td class="text-center tabular-nums">{{ formatDate(loan.ngayMuon) }}</td>
              <td class="text-center tabular-nums small">
                <div>
                  Đã xử lý:
                  <strong>{{ getLoanSummary(loan).returned }} / {{ getLoanSummary(loan).total }}</strong>
                  cuốn
                </div>
                <span
                  v-if="getLoanSummary(loan).overdue > 0"
                  class="badge bg-danger mt-1"
                >
                  Quá hạn {{ getLoanSummary(loan).overdue }} cuốn
                </span>
              </td>
              <td class="text-center">
                <StatusBadge type="phieuMuon" :value="loan.trangThai" />
              </td>
              <td class="text-center">
                <RouterLink
                  :to="`/staff/loans/${loan._id}`"
                  class="btn btn-sm btn-info text-white"
                  title="Xem chi tiết và xử lý trả / gia hạn"
                >
                  <i class="fas fa-eye me-1"></i>Chi tiết
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <PaginationBar
        :page="loanPagination.page"
        :limit="loanPagination.limit"
        :total-items="loanPagination.totalItems"
        :total-pages="loanPagination.totalPages"
        @change-page="(p) => { loanFilters.page = p; loadLoans() }"
      />
    </template>

    <!-- TAB 2: SÁCH ĐANG QUÁ HẠN -->
    <template v-else>
      <div class="p-3 border-bottom bg-white d-flex justify-content-between align-items-center">
        <div class="small text-muted">
          <i class="fas fa-circle-info text-danger me-1"></i>
          Danh sách các cuốn sách chưa trả đã vượt quá hạn trả (tự động đồng bộ trạng thái
          <strong>Quá hạn</strong> và tính tiền phạt tạm tính đến hôm nay).
        </div>
        <button
          type="button"
          class="btn btn-refresh"
          title="Làm mới danh sách quá hạn"
          :disabled="loadingOverdue"
          @click="loadOverdueItems"
        >
          <i class="fas fa-rotate-right" :class="{ 'fa-spin': loadingOverdue }"></i>
        </button>
      </div>

      <div class="table-responsive">
        <table class="table table-bordered table-admin">
          <thead>
            <tr>
              <th class="text-center" style="width: 50px">STT</th>
              <th style="width: 110px">Mã phiếu</th>
              <th>Độc giả & SĐT</th>
              <th>Sách quá hạn</th>
              <th class="text-center" style="width: 115px">Hạn trả</th>
              <th class="text-center" style="width: 165px">Trễ / Phạt tạm tính</th>
              <th class="text-center" style="width: 120px">Tác vụ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loadingOverdue && overdueItems.length === 0">
              <td colspan="7" class="text-center py-4 text-muted">
                <i class="fas fa-spinner fa-spin me-2 text-danger"></i>Đang tải danh sách sách quá hạn...
              </td>
            </tr>

            <tr v-else-if="overdueItems.length === 0">
              <td colspan="7" class="text-center py-5 text-success">
                <i class="fas fa-circle-check fa-2x opacity-75 d-block mb-2"></i>
                Hiện tại không có cuốn sách nào đang quá hạn!
              </td>
            </tr>

            <tr v-for="(item, idx) in overdueItems" :key="item.chiTietMuonId || idx" class="row-overdue">
              <td class="text-center tabular-nums">
                {{ (overduePagination.page - 1) * overduePagination.limit + idx + 1 }}
              </td>
              <td class="fw-bold tabular-nums">{{ item.maPhieuMuon }}</td>
              <td>
                <div class="fw-semibold">{{ getReaderName(item.docGia) }}</div>
                <small class="text-muted tabular-nums">
                  {{ item.maDocGia || item.docGia?.maDocGia || '—' }}
                  <template v-if="item.docGia?.dienThoai"> · {{ item.docGia.dienThoai }}</template>
                </small>
              </td>
              <td>
                <div class="fw-semibold text-primary">{{ item.tenSach }}</div>
                <small class="text-muted tabular-nums">{{ item.maSach }}</small>
              </td>
              <td class="text-center tabular-nums fw-bold text-danger">
                {{ formatDate(item.hanTra) }}
              </td>
              <td class="text-center tabular-nums">
                <span class="badge bg-danger">Trễ {{ item.soNgayTreTamTinh ?? 0 }} ngày</span>
                <div class="small fw-semibold text-danger mt-1">
                  {{ formatCurrency(item.tienPhatTamTinh) }}
                </div>
              </td>
              <td class="text-center">
                <RouterLink
                  :to="`/staff/loans/${item.phieuMuonId}`"
                  class="btn btn-sm btn-warning"
                >
                  <i class="fas fa-rotate-left me-1"></i>Xử lý trả
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <PaginationBar
        :page="overduePagination.page"
        :limit="overduePagination.limit"
        :total-items="overduePagination.totalItems"
        :total-pages="overduePagination.totalPages"
        @change-page="(p) => { overdueFilters.page = p; loadOverdueItems() }"
      />
    </template>
  </div>
</template>

<style scoped>
.loan-tab-btn {
  border: 1px solid transparent;
  border-top: 3px solid transparent;
  border-bottom: none;
  background: transparent;
  color: #5a6a7e;
  padding: 9px 16px;
  font-size: 13.5px;
  font-weight: 500;
  border-top-left-radius: 4px;
  border-top-right-radius: 4px;
  cursor: pointer;
  margin-bottom: -1px;
  transition: all 0.16s ease;
}

.loan-tab-btn:hover {
  color: var(--color-primary);
}

.loan-tab-btn.is-active {
  background: #ffffff;
  color: var(--color-primary);
  font-weight: 600;
  border-color: var(--border-color);
  border-top: 3px solid var(--color-primary);
}

.filter-select {
  width: 190px;
}

.filter-date {
  width: 150px;
}
</style>
