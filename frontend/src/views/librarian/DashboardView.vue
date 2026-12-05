<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { systemApi } from '@/api/system.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format'

const authStore = useAuthStore()
const toastStore = useToastStore()

const loading = ref(false)
const summary = ref(null)

async function loadSummary() {
  loading.value = true
  try {
    const res = await systemApi.getDashboardSummary()
    summary.value = res.data
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải dữ liệu thống kê tổng quan.')
  } finally {
    loading.value = false
  }
}

function getReaderName(docGia) {
  if (!docGia) return '—'
  return `${docGia.hoLot || ''} ${docGia.ten || ''}`.trim() || '—'
}

onMounted(loadSummary)
</script>

<template>
  <div>
    <!-- Thanh thao tác nhanh -->
    <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <RouterLink to="/staff/loans/create" class="btn btn-primary">
        <i class="fas fa-plus-circle me-1"></i>Lập phiếu mượn
      </RouterLink>
      <RouterLink to="/staff/books" class="btn btn-success">
        <i class="fas fa-book me-1"></i>Quản lý Đầu sách
      </RouterLink>
      <RouterLink to="/staff/readers" class="btn btn-info">
        <i class="fas fa-users me-1"></i>Quản lý Độc giả
      </RouterLink>
      <RouterLink v-if="authStore.isAdmin" to="/admin/settings" class="btn btn-outline-secondary">
        <i class="fas fa-gears me-1"></i>Cấu hình Thư viện
      </RouterLink>

      <button
        type="button"
        class="btn btn-outline-secondary ms-auto"
        :disabled="loading"
        @click="loadSummary"
      >
        <i class="fas fa-rotate-right me-1" :class="{ 'fa-spin': loading }"></i>Làm mới số liệu
      </button>
    </div>

    <div v-if="loading && !summary" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tổng hợp số liệu thư viện...</div>
    </div>

    <template v-else-if="summary">
      <!-- Hàng 1: 4 Thẻ KPI chuẩn AdminLTE -->
      <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-box kpi-primary">
            <div class="kpi-inner">
              <div class="kpi-value tabular-nums">{{ summary.sach?.tongSoDauSach ?? 0 }}</div>
              <div class="kpi-label">Đầu sách ({{ summary.sach?.tongSoNhaXuatBan ?? 0 }} NXB)</div>
              <div class="kpi-sub tabular-nums">
                Khả dụng: <strong>{{ summary.sach?.soQuyenKhaDung ?? 0 }}</strong> /
                {{ summary.sach?.tongSoQuyen ?? 0 }} quyển
              </div>
            </div>
            <i class="fas fa-book kpi-icon"></i>
            <RouterLink to="/staff/books" class="kpi-footer">
              Xem danh sách sách <i class="fas fa-arrow-circle-right ms-1"></i>
            </RouterLink>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-box kpi-success">
            <div class="kpi-inner">
              <div class="kpi-value tabular-nums">{{ summary.docGia?.tongSoDocGia ?? 0 }}</div>
              <div class="kpi-label">Độc giả</div>
              <div class="kpi-sub tabular-nums">
                Được mượn: <strong>{{ summary.docGia?.soDocGiaDuocMuon ?? 0 }}</strong> · Hạn chế:
                <strong>{{ summary.docGia?.soDocGiaBiHanChe ?? 0 }}</strong>
              </div>
            </div>
            <i class="fas fa-users kpi-icon"></i>
            <RouterLink to="/staff/readers" class="kpi-footer">
              Quản lý độc giả <i class="fas fa-arrow-circle-right ms-1"></i>
            </RouterLink>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div
            class="kpi-box"
            :class="(summary.muonTra?.soSachQuaHan ?? 0) > 0 ? 'kpi-danger' : 'kpi-warning'"
          >
            <div class="kpi-inner">
              <div class="kpi-value tabular-nums">{{ summary.muonTra?.soSachDangMuon ?? 0 }}</div>
              <div class="kpi-label">
                Sách đang mượn ({{ summary.muonTra?.soPhieuMuonDangMo ?? 0 }} phiếu mở)
              </div>
              <div class="kpi-sub tabular-nums">
                Đang quá hạn: <strong>{{ summary.muonTra?.soSachQuaHan ?? 0 }}</strong> cuốn
              </div>
            </div>
            <i class="fas fa-book-reader kpi-icon"></i>
            <RouterLink
              :to="
                (summary.muonTra?.soSachQuaHan ?? 0) > 0
                  ? '/staff/loans?tab=overdue'
                  : '/staff/loans'
              "
              class="kpi-footer"
            >
              {{ (summary.muonTra?.soSachQuaHan ?? 0) > 0 ? 'Xem sách quá hạn' : 'Quản lý phiếu mượn' }}
              <i class="fas fa-arrow-circle-right ms-1"></i>
            </RouterLink>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-box kpi-danger">
            <div class="kpi-inner">
              <div class="kpi-value kpi-value-sm tabular-nums">
                {{ formatCurrency(summary.khoanPhat?.tongTienPhatChuaThu) }}
              </div>
              <div class="kpi-label">
                Tiền phạt chưa thu ({{ summary.khoanPhat?.soKhoanPhatChuaXuLy ?? 0 }} khoản)
              </div>
              <div class="kpi-sub tabular-nums">
                Đã thu: <strong>{{ formatCurrency(summary.khoanPhat?.tongTienPhatDaThu) }}</strong>
              </div>
            </div>
            <i class="fas fa-coins kpi-icon"></i>
            <RouterLink to="/staff/fines" class="kpi-footer">
              Xử lý khoản phạt <i class="fas fa-arrow-circle-right ms-1"></i>
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Hàng 2: Thống kê phụ tồn kho & nhân sự -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-3">
          <div class="admin-card p-3 text-center">
            <div class="small text-muted">Phiếu đã hoàn tất</div>
            <div class="fs-5 fw-bold text-success tabular-nums">
              {{ summary.muonTra?.soPhieuMuonHoanTat ?? 0 }}
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="admin-card p-3 text-center">
            <div class="small text-muted">Sách hư hỏng</div>
            <div class="fs-5 fw-bold text-warning tabular-nums">
              {{ summary.sach?.soQuyenHuHong ?? 0 }}
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="admin-card p-3 text-center">
            <div class="small text-muted">Sách đã mất</div>
            <div class="fs-5 fw-bold text-danger tabular-nums">
              {{ summary.sach?.soQuyenDaMat ?? 0 }}
            </div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="admin-card p-3 text-center">
            <div class="small text-muted">Tổng nhân viên</div>
            <div class="fs-5 fw-bold tabular-nums" style="color: var(--color-admin)">
              {{ summary.nhanVien?.tongSoNhanVien ?? 0 }}
            </div>
          </div>
        </div>
      </div>

      <!-- Hàng 3: Hoạt động gần đây -->
      <div class="row g-3">
        <!-- Phiếu mượn mới nhất -->
        <div :class="authStore.isAdmin ? 'col-lg-6' : 'col-12'">
          <div class="admin-card overflow-hidden h-100">
            <div class="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
              <h2 class="h6 fw-bold mb-0">
                <i class="fas fa-file-lines text-primary me-2"></i>Phiếu mượn mới nhất
              </h2>
              <RouterLink to="/staff/loans" class="small text-decoration-none">
                Xem tất cả &raquo;
              </RouterLink>
            </div>

            <div class="table-responsive">
              <table class="table table-sm table-bordered table-admin mb-0">
                <thead>
                  <tr>
                    <th>Mã phiếu</th>
                    <th>Độc giả</th>
                    <th class="text-center">Ngày mượn</th>
                    <th class="text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!(summary.hoatDongGanDay?.phieuMuonMoiNhat?.length)">
                    <td colspan="4" class="text-center py-4 text-muted small">
                      Chưa có phiếu mượn nào gần đây.
                    </td>
                  </tr>
                  <tr
                    v-for="loan in summary.hoatDongGanDay?.phieuMuonMoiNhat || []"
                    :key="loan._id"
                  >
                    <td class="fw-semibold tabular-nums">
                      <RouterLink :to="`/staff/loans/${loan._id}`" class="text-decoration-none">
                        {{ loan.maPhieuMuon }}
                      </RouterLink>
                    </td>
                    <td class="small">{{ getReaderName(loan.docGiaId) }}</td>
                    <td class="text-center small tabular-nums">{{ formatDate(loan.ngayMuon) }}</td>
                    <td class="text-center">
                      <StatusBadge type="phieuMuon" :value="loan.trangThai" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Nhật ký hệ thống gần nhất (chỉ QUAN_TRI) -->
        <div v-if="authStore.isAdmin" class="col-lg-6">
          <div class="admin-card overflow-hidden h-100">
            <div class="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
              <h2 class="h6 fw-bold mb-0">
                <i class="fas fa-clock-rotate-left text-primary me-2"></i>Nhật ký hệ thống gần nhất
              </h2>
              <RouterLink to="/admin/audit-logs" class="small text-decoration-none">
                Xem tất cả &raquo;
              </RouterLink>
            </div>

            <div class="table-responsive">
              <table class="table table-sm table-bordered table-admin mb-0">
                <thead>
                  <tr>
                    <th>Thời điểm</th>
                    <th>Hành động</th>
                    <th>Người thực hiện</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!(summary.hoatDongGanDay?.nhatKyMoiNhat?.length)">
                    <td colspan="3" class="text-center py-4 text-muted small">
                      Chưa có bản ghi nhật ký nào.
                    </td>
                  </tr>
                  <tr v-for="log in summary.hoatDongGanDay?.nhatKyMoiNhat || []" :key="log._id">
                    <td class="small tabular-nums text-nowrap">
                      {{ formatDateTime(log.thoiDiem) }}
                    </td>
                    <td class="small">
                      <span class="badge bg-light text-dark border">{{ log.hanhDong }}</span>
                      <div v-if="log.lyDo" class="text-muted text-truncate" style="max-width: 190px">
                        {{ log.lyDo }}
                      </div>
                    </td>
                    <td class="small">
                      {{ log.nguoiThucHienId?.tenDangNhap || '—' }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.kpi-box {
  position: relative;
  border-radius: 5px;
  color: #ffffff;
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.09);
  display: flex;
  flex-direction: column;
  height: 100%;
}

.kpi-primary {
  background-color: var(--color-primary);
}
.kpi-success {
  background-color: var(--color-success);
}
.kpi-warning {
  background-color: var(--color-warning);
}
.kpi-danger {
  background-color: var(--color-danger);
}

.kpi-inner {
  padding: 14px 16px;
  position: relative;
  z-index: 1;
  flex: 1;
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.15;
}

.kpi-value-sm {
  font-size: 22px;
}

.kpi-label {
  font-size: 13.5px;
  font-weight: 500;
  margin-top: 4px;
}

.kpi-sub {
  font-size: 12px;
  opacity: 0.92;
  margin-top: 4px;
}

.kpi-icon {
  position: absolute;
  top: 14px;
  right: 14px;
  font-size: 52px;
  color: rgba(0, 0, 0, 0.14);
  z-index: 0;
}

.kpi-footer {
  display: block;
  text-align: center;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.12);
  color: rgba(255, 255, 255, 0.92);
  text-decoration: none;
  font-size: 12.5px;
  transition: background 0.15s;
}

.kpi-footer:hover {
  background: rgba(0, 0, 0, 0.2);
  color: #ffffff;
}
</style>
