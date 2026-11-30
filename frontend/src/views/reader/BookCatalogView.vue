<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { bookApi } from '@/api/book.api'
import { publisherApi } from '@/api/publisher.api'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import InputSearch from '@/components/InputSearch.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatCurrency } from '@/utils/format'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const books = ref([])
const publishers = ref([])
const loading = ref(false)
const viewMode = ref('grid') // 'grid' | 'table'

const filters = reactive({
  tuKhoa: '',
  nhaXuatBanId: '',
  trangThaiLuuThong: '',
  chiConSan: false,
  page: 1,
  limit: 12,
})

const pagination = reactive({
  page: 1,
  limit: 12,
  totalItems: 0,
  totalPages: 1,
})

// Modal chi tiết sách
const detailModal = reactive({
  show: false,
  loading: false,
  book: null,
})

const hasActiveFilters = computed(() =>
  Boolean(
    filters.tuKhoa.trim() ||
      filters.nhaXuatBanId ||
      filters.trangThaiLuuThong ||
      filters.chiConSan
  )
)

async function loadPublishers() {
  try {
    const res = await publisherApi.getList({ trangThai: 'HOAT_DONG', limit: 100 })
    publishers.value = res.data?.danhSach || []
  } catch {
    publishers.value = []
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
    Object.assign(pagination, res.data?.phanTrang || {
      page: 1,
      limit: filters.limit,
      totalItems: 0,
      totalPages: 1,
    })
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách sách.')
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
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function openDetail(book) {
  detailModal.show = true
  detailModal.loading = true
  detailModal.book = book
  try {
    const res = await bookApi.getById(book._id)
    detailModal.book = res.data
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải chi tiết sách.')
  } finally {
    detailModal.loading = false
  }
}

function closeDetail() {
  detailModal.show = false
  detailModal.book = null
}

function goToLogin() {
  closeDetail()
  router.push({ name: 'login', query: { redirect: '/reader/books' } })
}

function getStockBadge(book) {
  if (book.trangThaiLuuThong === 'TAM_NGUNG') {
    return { text: 'Tạm ngưng lưu thông', cls: 'bg-warning text-dark' }
  }
  if (book.trangThaiLuuThong === 'NGUNG_LUU_THONG') {
    return { text: 'Ngừng lưu thông', cls: 'bg-secondary' }
  }
  if (book.soQuyenKhaDung > 0) {
    return { text: `Còn ${book.soQuyenKhaDung}/${book.tongSoQuyen} quyển`, cls: 'bg-success' }
  }
  return { text: 'Tạm hết sách', cls: 'bg-danger' }
}

onMounted(() => {
  loadPublishers()
  loadBooks()
})
</script>

<template>
  <div>
    <!-- Tiêu đề trang -->
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div>
        <h1 class="h4 fw-bold mb-1">
          <i class="fas fa-book-open text-primary me-2"></i>Tra cứu Sách Thư viện
        </h1>
        <p class="text-muted small mb-0">
          Tìm kiếm đầu sách, kiểm tra số lượng khả dụng và thông tin nhà xuất bản
        </p>
      </div>
      <div class="text-muted small tabular-nums">
        Tổng cộng: <strong>{{ pagination.totalItems }}</strong> đầu sách
      </div>
    </div>

    <!-- Thanh tìm kiếm & bộ lọc -->
    <div class="admin-card p-3 mb-4">
      <div class="d-flex flex-wrap align-items-center gap-2">
        <InputSearch
          v-model="filters.tuKhoa"
          placeholder="Tìm theo tên sách, mã sách, tác giả..."
          :loading="loading"
          @submit="handleSearch"
        />

        <select
          v-model="filters.nhaXuatBanId"
          class="form-select filter-select"
          @change="handleSearch"
        >
          <option value="">Tất cả Nhà xuất bản</option>
          <option v-for="nxb in publishers" :key="nxb._id" :value="nxb._id">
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
        </select>

        <div class="form-check ms-1 mb-0">
          <input
            id="chkAvailable"
            v-model="filters.chiConSan"
            type="checkbox"
            class="form-check-input"
            @change="handleSearch"
          />
          <label for="chkAvailable" class="form-check-label small user-select-none">
            Chỉ hiện sách còn sẵn
          </label>
        </div>

        <div class="ms-auto d-flex align-items-center gap-2">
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

          <div class="btn-group" role="group" aria-label="Chế độ hiển thị">
            <button
              type="button"
              class="btn btn-sm"
              :class="viewMode === 'grid' ? 'btn-primary' : 'btn-outline-secondary'"
              title="Hiển thị dạng lưới"
              @click="viewMode = 'grid'"
            >
              <i class="fas fa-grip"></i>
            </button>
            <button
              type="button"
              class="btn btn-sm"
              :class="viewMode === 'table' ? 'btn-primary' : 'btn-outline-secondary'"
              title="Hiển thị dạng bảng"
              @click="viewMode = 'table'"
            >
              <i class="fas fa-list"></i>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading && books.length === 0" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tải danh mục sách...</div>
    </div>

    <!-- Empty State -->
    <div v-else-if="books.length === 0" class="admin-card p-5 text-center">
      <i class="fas fa-book-open fa-3x text-muted opacity-50 mb-3"></i>
      <h2 class="h6 fw-bold mb-1">Không tìm thấy đầu sách nào phù hợp</h2>
      <p class="text-muted small mb-3">
        Thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt điều kiện lọc.
      </p>
      <button
        v-if="hasActiveFilters"
        type="button"
        class="btn btn-sm btn-outline-primary"
        @click="resetFilters"
      >
        <i class="fas fa-rotate-left me-1"></i>Đặt lại bộ lọc
      </button>
    </div>

    <!-- Chế độ Lưới thẻ (Card Grid) -->
    <template v-else-if="viewMode === 'grid'">
      <div class="row g-3 mb-3">
        <div v-for="book in books" :key="book._id" class="col-12 col-sm-6 col-lg-4 col-xl-3">
          <div class="book-card h-100 d-flex flex-column">
            <div class="book-card-body flex-grow-1">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                <span class="book-code tabular-nums">{{ book.maSach }}</span>
                <span class="badge" :class="getStockBadge(book).cls">
                  {{ getStockBadge(book).text }}
                </span>
              </div>

              <h3 class="book-title" :title="book.tenSach">{{ book.tenSach }}</h3>

              <div class="book-meta small text-muted mt-2">
                <div class="text-truncate" :title="book.nguonGocTacGia">
                  <i class="fas fa-pen-nib me-1"></i>{{ book.nguonGocTacGia || 'Chưa rõ tác giả' }}
                </div>
                <div class="text-truncate" :title="book.nhaXuatBanId?.tenNXB">
                  <i class="fas fa-building me-1"></i>
                  {{ book.nhaXuatBanId?.tenNXB || book.maNXB || '—' }}
                </div>
                <div class="d-flex justify-content-between align-items-center mt-1 tabular-nums">
                  <span><i class="fas fa-calendar me-1"></i>Năm XB: {{ book.namXuatBan || '—' }}</span>
                  <span class="badge-free">Mượn miễn phí</span>
                </div>
              </div>
            </div>

            <div class="book-card-footer">
              <button
                type="button"
                class="btn btn-sm btn-outline-primary w-100"
                @click="openDetail(book)"
              >
                <i class="fas fa-eye me-1"></i>Xem chi tiết
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="admin-card overflow-hidden">
        <PaginationBar
          :page="pagination.page"
          :limit="pagination.limit"
          :total-items="pagination.totalItems"
          :total-pages="pagination.totalPages"
          @change-page="handlePageChange"
        />
      </div>
    </template>

    <!-- Chế độ Bảng (Table) -->
    <div v-else class="admin-card overflow-hidden">
      <div class="table-responsive">
        <table class="table table-bordered table-admin">
          <thead>
            <tr>
              <th class="text-center" style="width: 56px">STT</th>
              <th style="width: 100px">Mã sách</th>
              <th>Tên sách & Tác giả</th>
              <th>Nhà xuất bản</th>
              <th class="text-center" style="width: 90px">Năm XB</th>
              <th class="text-center" style="width: 145px">Tình trạng</th>
              <th class="text-center" style="width: 90px">Chi tiết</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(book, idx) in books" :key="book._id">
              <td class="text-center tabular-nums">
                {{ (pagination.page - 1) * pagination.limit + idx + 1 }}
              </td>
              <td class="fw-semibold tabular-nums">{{ book.maSach }}</td>
              <td>
                <div class="fw-semibold">{{ book.tenSach }}</div>
                <small class="text-muted">{{ book.nguonGocTacGia || '—' }}</small>
              </td>
              <td>{{ book.nhaXuatBanId?.tenNXB || book.maNXB || '—' }}</td>
              <td class="text-center tabular-nums">{{ book.namXuatBan || '—' }}</td>
              <td class="text-center">
                <span class="badge" :class="getStockBadge(book).cls">
                  {{ getStockBadge(book).text }}
                </span>
              </td>
              <td class="text-center">
                <button
                  type="button"
                  class="btn btn-icon-sm btn-info"
                  title="Xem chi tiết sách"
                  @click="openDetail(book)"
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
        @change-page="handlePageChange"
      />
    </div>

    <!-- Modal Chi tiết Sách -->
    <Teleport to="body">
      <div v-if="detailModal.show" class="modal-backdrop-custom" @click.self="closeDetail">
        <div class="detail-dialog modal-animate" role="dialog" aria-modal="true">
          <div class="detail-header d-flex justify-content-between align-items-center">
            <h5 class="mb-0 fw-bold">
              <i class="fas fa-book text-primary me-2"></i>Chi tiết đầu sách
            </h5>
            <button type="button" class="btn-close" aria-label="Đóng" @click="closeDetail"></button>
          </div>

          <div v-if="detailModal.book" class="detail-body">
            <div class="mb-3">
              <div class="d-flex flex-wrap align-items-center gap-2">
                <span class="book-code tabular-nums">{{ detailModal.book.maSach }}</span>
                <StatusBadge type="luuThong" :value="detailModal.book.trangThaiLuuThong" />
                <span class="badge-free">Mượn miễn phí</span>
              </div>
              <h4 class="h5 fw-bold mt-2 mb-0">{{ detailModal.book.tenSach }}</h4>
            </div>

            <div class="row g-2 small mb-3">
              <div class="col-sm-6">
                <span class="text-muted">Tác giả / Nguồn gốc:</span>
                <div class="fw-medium">{{ detailModal.book.nguonGocTacGia || '—' }}</div>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Năm xuất bản:</span>
                <div class="fw-medium tabular-nums">{{ detailModal.book.namXuatBan || '—' }}</div>
              </div>
              <div class="col-12">
                <span class="text-muted">Nhà xuất bản:</span>
                <div class="fw-medium">
                  {{ detailModal.book.nhaXuatBanId?.tenNXB || detailModal.book.maNXB || '—' }}
                  <span v-if="detailModal.book.nhaXuatBanId?.diaChi" class="text-muted fw-normal">
                    — {{ detailModal.book.nhaXuatBanId.diaChi }}
                  </span>
                </div>
              </div>
              <div class="col-12 pt-1">
                <span class="text-muted">
                  Giá bìa (căn cứ bồi thường):
                  <strong class="text-dark tabular-nums">
                    {{ formatCurrency(detailModal.book.donGia) }}
                  </strong>
                  · <span class="text-success fw-medium">Mượn miễn phí</span>
                </span>
              </div>
            </div>

            <!-- Thống kê số lượng -->
            <div class="row g-2 text-center mb-3">
              <div class="col-4">
                <div class="stock-box">
                  <div class="small text-muted">Tổng quyển</div>
                  <div class="fs-5 fw-bold tabular-nums">{{ detailModal.book.tongSoQuyen }}</div>
                </div>
              </div>
              <div class="col-4">
                <div class="stock-box stock-box-success">
                  <div class="small text-muted">Khả dụng</div>
                  <div class="fs-5 fw-bold text-success tabular-nums">
                    {{ detailModal.book.soQuyenKhaDung }}
                  </div>
                </div>
              </div>
              <div class="col-4">
                <div class="stock-box">
                  <div class="small text-muted">Đang mượn</div>
                  <div class="fs-5 fw-bold text-primary tabular-nums">
                    {{ detailModal.book.soQuyenDangMuon }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Hướng dẫn mượn theo trạng thái đăng nhập -->
            <div v-if="!authStore.isAuthenticated" class="alert alert-light border small mb-0">
              <i class="fas fa-circle-info text-primary me-1"></i>
              Đăng nhập bằng tài khoản Độc giả để xem lịch sử mượn trả và theo dõi hạn trả sách.
            </div>
            <div
              v-else-if="authStore.isReaderRestricted"
              class="alert alert-warning small mb-0"
            >
              <i class="fas fa-triangle-exclamation me-1"></i>
              Tài khoản của bạn đang bị <strong>hạn chế quyền mượn sách mới</strong>. Vui lòng liên
              hệ thủ thư để được hỗ trợ.
            </div>
            <div v-else-if="authStore.isReader" class="alert alert-info small mb-0">
              <i class="fas fa-id-card me-1"></i>
              Vui lòng mang mã độc giả <strong>{{ authStore.hoSo?.maDocGia }}</strong> đến quầy thủ
              thư để lập phiếu mượn cuốn sách này.
            </div>
          </div>

          <div class="detail-footer d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-outline-secondary" @click="closeDetail">
              Đóng
            </button>
            <button
              v-if="!authStore.isAuthenticated"
              type="button"
              class="btn btn-primary"
              @click="goToLogin"
            >
              Đăng nhập để theo dõi mượn
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.filter-select {
  width: 210px;
}

.filter-select-sm {
  width: 175px;
}

.book-card {
  background: #ffffff;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  overflow: hidden;
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.book-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.08);
  border-color: var(--color-primary);
}

.book-card-body {
  padding: 14px;
}

.book-card-footer {
  padding: 10px 14px;
  background-color: #f8f9fa;
  border-top: 1px solid var(--border-color);
}

.book-code {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  color: #495057;
  background-color: #edf2f7;
  padding: 2px 8px;
  border-radius: 4px;
}

.badge-free {
  display: inline-block;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-success-dark);
  background-color: rgba(0, 166, 90, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.book-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-main);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 40px;
  margin-bottom: 0;
}

.book-meta > div {
  margin-bottom: 3px;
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

.detail-dialog {
  background: #ffffff;
  border-radius: 6px;
  width: 100%;
  max-width: 580px;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.22);
  overflow: hidden;
}

.detail-header {
  padding: 14px 18px;
  background: #f8f9fa;
  border-bottom: 1px solid var(--border-color);
}

.detail-body {
  padding: 18px;
}

.detail-footer {
  padding: 12px 18px;
  background: #f8f9fa;
  border-top: 1px solid var(--border-color);
}

.stock-box {
  border: 1px solid var(--border-color);
  border-radius: 6px;
  padding: 8px;
  background: #f8f9fa;
}

.stock-box-success {
  border-color: rgba(0, 166, 90, 0.35);
  background: rgba(0, 166, 90, 0.06);
}
</style>
