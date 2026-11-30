<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { loanApi } from '@/api/loan.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatDate } from '@/utils/format'

const authStore = useAuthStore()
const toastStore = useToastStore()

const loans = ref([])
const loading = ref(false)
const expandedIds = reactive({})

const filters = reactive({
  trangThai: '',
  coSachQuaHan: false,
  page: 1,
  limit: 10,
})

const pagination = reactive({
  page: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 1,
})

const overdueCountOnPage = computed(() =>
  loans.value.reduce((acc, loan) => {
    const items = Array.isArray(loan.chiTietMuon) ? loan.chiTietMuon : []
    return acc + items.filter((i) => i.trangThai === 'QUA_HAN').length
  }, 0)
)

function toggleExpand(loanId) {
  expandedIds[loanId] = !expandedIds[loanId]
}

async function loadMyLoans() {
  loading.value = true
  try {
    const params = {
      page: filters.page,
      limit: filters.limit,
      trangThai: filters.trangThai,
    }
    if (filters.coSachQuaHan) {
      params.coSachQuaHan = 'true'
    }
    const res = await loanApi.getMyHistory(params)
    loans.value = res.data?.danhSach || []
    Object.assign(
      pagination,
      res.data?.phanTrang || {
        page: 1,
        limit: filters.limit,
        totalItems: 0,
        totalPages: 1,
      }
    )
    // Tự mở phiếu đang mở đầu tiên cho độc giả dễ xem
    const firstOpen = loans.value.find((l) => l.trangThai === 'DANG_MO')
    if (firstOpen) expandedIds[firstOpen._id] = true
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải lịch sử mượn sách.')
  } finally {
    loading.value = false
  }
}

function handleFilterChange() {
  filters.page = 1
  loadMyLoans()
}

onMounted(loadMyLoans)
</script>

<template>
  <div>
    <h1 class="h4 fw-bold mb-3">
      <i class="fas fa-book-reader text-primary me-2"></i>Phiếu mượn của tôi
    </h1>

    <!-- 3 thẻ tóm tắt nhanh -->
    <div class="row g-3 mb-4">
      <div class="col-md-4">
        <div class="admin-card p-3 d-flex align-items-center justify-content-between">
          <div>
            <div class="small text-muted">Sách đang mượn</div>
            <div class="fs-4 fw-bold text-primary tabular-nums">
              {{ authStore.hoSo?.soSachDangMuon || 0 }} quyển
            </div>
          </div>
          <i class="fas fa-book fa-2x text-primary opacity-25"></i>
        </div>
      </div>

      <div class="col-md-4">
        <div
          class="admin-card p-3 d-flex align-items-center justify-content-between"
          style="border-top-color: var(--color-danger)"
        >
          <div>
            <div class="small text-muted">Sách quá hạn (trang này)</div>
            <div
              class="fs-4 fw-bold tabular-nums"
              :class="overdueCountOnPage > 0 ? 'text-danger' : 'text-success'"
            >
              {{ overdueCountOnPage }} quyển
            </div>
          </div>
          <i class="fas fa-clock fa-2x text-danger opacity-25"></i>
        </div>
      </div>

      <div class="col-md-4">
        <div
          class="admin-card p-3 d-flex align-items-center justify-content-between"
          style="border-top-color: var(--color-success)"
        >
          <div>
            <div class="small text-muted">Tổng phiếu mượn</div>
            <div class="fs-4 fw-bold text-dark tabular-nums">
              {{ pagination.totalItems }} phiếu
            </div>
          </div>
          <i class="fas fa-file-lines fa-2x text-success opacity-25"></i>
        </div>
      </div>
    </div>

    <!-- Bộ lọc -->
    <div class="admin-card p-3 mb-3 d-flex flex-wrap align-items-center gap-2">
      <select
        v-model="filters.trangThai"
        class="form-select"
        style="width: 210px"
        @change="handleFilterChange"
      >
        <option value="">Tất cả trạng thái phiếu</option>
        <option value="DANG_MO">Đang mở (Đang mượn)</option>
        <option value="HOAN_TAT">Đã hoàn tất</option>
        <option value="DA_HUY">Đã hủy</option>
      </select>

      <div class="form-check ms-1 mb-0">
        <input
          id="readerOverdueChk"
          v-model="filters.coSachQuaHan"
          type="checkbox"
          class="form-check-input"
          @change="handleFilterChange"
        />
        <label for="readerOverdueChk" class="form-check-label small user-select-none">
          Chỉ hiện phiếu có sách quá hạn
        </label>
      </div>

      <button
        type="button"
        class="btn btn-refresh ms-auto"
        title="Làm mới"
        :disabled="loading"
        @click="loadMyLoans"
      >
        <i class="fas fa-rotate-right" :class="{ 'fa-spin': loading }"></i>
      </button>
    </div>

    <!-- Danh sách phiếu dạng Accordion -->
    <div v-if="loading && loans.length === 0" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tải lịch sử mượn sách...</div>
    </div>

    <div v-else-if="loans.length === 0" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-book-open fa-3x opacity-50 mb-3"></i>
      <div class="fw-semibold">Bạn chưa có phiếu mượn nào phù hợp.</div>
    </div>

    <div v-else class="d-flex flex-column gap-3 mb-3">
      <div v-for="loan in loans" :key="loan._id" class="admin-card overflow-hidden">
        <button
          type="button"
          class="loan-accordion-header w-100 text-start border-0 bg-white p-3 d-flex flex-wrap justify-content-between align-items-center gap-2"
          @click="toggleExpand(loan._id)"
        >
          <div class="d-flex align-items-center gap-2">
            <span class="fw-bold text-primary tabular-nums">{{ loan.maPhieuMuon }}</span>
            <StatusBadge type="phieuMuon" :value="loan.trangThai" />
            <span class="small text-muted tabular-nums">
              · Ngày mượn: {{ formatDate(loan.ngayMuon) }}
            </span>
          </div>

          <div class="d-flex align-items-center gap-3 small">
            <span class="text-muted tabular-nums">
              {{ loan.chiTietMuon?.length || 0 }} cuốn sách
            </span>
            <i
              class="fas fa-chevron-down chevron-icon"
              :class="{ 'is-open': expandedIds[loan._id] }"
            ></i>
          </div>
        </button>

        <div v-if="expandedIds[loan._id]" class="border-top">
          <div class="table-responsive">
            <table class="table table-sm table-bordered table-admin mb-0">
              <thead>
                <tr>
                  <th style="width: 90px">Mã sách</th>
                  <th>Tên sách</th>
                  <th class="text-center" style="width: 115px">Hạn trả</th>
                  <th class="text-center" style="width: 115px">Ngày trả</th>
                  <th class="text-center" style="width: 105px">Gia hạn</th>
                  <th class="text-center" style="width: 145px">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in loan.chiTietMuon || []"
                  :key="item._id"
                  :class="{ 'row-overdue': item.trangThai === 'QUA_HAN' }"
                >
                  <td class="fw-semibold tabular-nums small">{{ item.maSach }}</td>
                  <td class="fw-medium">{{ item.tenSach }}</td>
                  <td
                    class="text-center tabular-nums"
                    :class="{ 'fw-bold text-danger': item.trangThai === 'QUA_HAN' }"
                  >
                    {{ formatDate(item.hanTra) }}
                  </td>
                  <td class="text-center tabular-nums">{{ formatDate(item.ngayTraThucTe) }}</td>
                  <td class="text-center tabular-nums small">
                    {{ item.lichSuGiaHan?.length || 0 }} lần
                  </td>
                  <td class="text-center">
                    <StatusBadge type="chiTietMuon" :value="item.trangThai" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="admin-card overflow-hidden">
        <PaginationBar
          :page="pagination.page"
          :limit="pagination.limit"
          :total-items="pagination.totalItems"
          :total-pages="pagination.totalPages"
          @change-page="(p) => { filters.page = p; loadMyLoans() }"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.loan-accordion-header {
  cursor: pointer;
  transition: background-color 0.15s;
}
.loan-accordion-header:hover {
  background-color: #f8fbfe !important;
}
.chevron-icon {
  transition: transform 0.2s ease;
  color: #6c757d;
}
.chevron-icon.is-open {
  transform: rotate(180deg);
  color: var(--color-primary);
}
</style>
