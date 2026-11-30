<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { readerApi } from '@/api/reader.api'
import { bookApi } from '@/api/book.api'
import { loanApi } from '@/api/loan.api'
import { systemApi } from '@/api/system.api'
import { useToastStore } from '@/stores/toast.store'
import StatusBadge from '@/components/StatusBadge.vue'
import { formatCurrency } from '@/utils/format'

const router = useRouter()
const toastStore = useToastStore()

// Chính sách thư viện (đọc động từ cau_hinh_thu_vien)
const settings = reactive({
  soNgayMuonMacDinh: 14,
  soSachMuonToiDa: 5,
  hanCheMuonKhiCoViPham: true,
})

// Tìm & chọn Độc giả
const readerKeyword = ref('')
const readerList = ref([])
const loadingReaders = ref(false)
const selectedReader = ref(null)
const ghiChu = ref('')

// Tìm & chọn Sách khả dụng
const bookKeyword = ref('')
const availableBooks = ref([])
const loadingBooks = ref(false)
const selectedBooks = ref([]) // [{ book, hanTra: '' }]

const submitting = ref(false)
const submitError = ref('')

const todayIso = computed(() => new Date().toISOString().slice(0, 10))

const remainingQuota = computed(() => {
  if (!selectedReader.value) return settings.soSachMuonToiDa
  return Math.max(0, settings.soSachMuonToiDa - Number(selectedReader.value.soSachDangMuon || 0))
})

const readerBlockReasons = computed(() => {
  const r = selectedReader.value
  if (!r) return []
  const reasons = []
  if (r.trangThaiHoSo !== 'HOAT_DONG') {
    reasons.push('Hồ sơ độc giả đang ngừng hoạt động.')
  }
  if (r.taiKhoanId?.trangThai === 'BI_KHOA') {
    reasons.push('Tài khoản độc giả đang bị khóa (BR-03).')
  }
  if (r.trangThaiQuyenMuon === 'BI_HAN_CHE') {
    reasons.push(
      `Độc giả đang bị hạn chế quyền mượn${r.lyDoHanCheMuon ? `: ${r.lyDoHanCheMuon}` : ''}.`
    )
  }
  if (settings.hanCheMuonKhiCoViPham && Number(r.tongTienPhatChuaTra || 0) > 0) {
    reasons.push(
      `Độc giả còn nợ tiền phạt ${formatCurrency(r.tongTienPhatChuaTra)} chưa thanh toán.`
    )
  }
  if (remainingQuota.value <= 0) {
    reasons.push(
      `Độc giả đã mượn tối đa ${settings.soSachMuonToiDa} quyển theo quy định hiện tại.`
    )
  }
  return reasons
})

const isOverQuota = computed(() => selectedBooks.value.length > remainingQuota.value)

const canSubmit = computed(
  () =>
    Boolean(selectedReader.value) &&
    readerBlockReasons.value.length === 0 &&
    selectedBooks.value.length > 0 &&
    !isOverQuota.value &&
    !submitting.value
)

function getReaderName(r) {
  if (!r) return '—'
  return `${r.hoLot || ''} ${r.ten || ''}`.trim()
}

function isBookSelected(bookId) {
  return selectedBooks.value.some((item) => item.book._id === bookId)
}

function addBook(book) {
  if (isBookSelected(book._id)) return
  if (selectedReader.value && selectedBooks.value.length >= remainingQuota.value) {
    toastStore.warning(
      `Độc giả này chỉ có thể mượn tối đa thêm ${remainingQuota.value} quyển nữa.`
    )
    return
  }
  selectedBooks.value.push({
    book,
    hanTra: '',
  })
}

function removeBook(bookId) {
  selectedBooks.value = selectedBooks.value.filter((item) => item.book._id !== bookId)
}

async function loadSettings() {
  try {
    const res = await systemApi.getSettings()
    if (res.data) {
      settings.soNgayMuonMacDinh = Number(res.data.soNgayMuonMacDinh || 14)
      settings.soSachMuonToiDa = Number(res.data.soSachMuonToiDa || 5)
      settings.hanCheMuonKhiCoViPham = Boolean(res.data.hanCheMuonKhiCoViPham ?? true)
    }
  } catch {
    // Giữ giá trị mặc định nếu không đọc được cấu hình
  }
}

async function searchReaders() {
  loadingReaders.value = true
  try {
    const res = await readerApi.getList({
      tuKhoa: readerKeyword.value.trim(),
      trangThaiHoSo: 'HOAT_DONG',
      limit: 15,
    })
    readerList.value = res.data?.danhSach || []
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách độc giả.')
  } finally {
    loadingReaders.value = false
  }
}

async function searchBooks() {
  loadingBooks.value = true
  try {
    const res = await bookApi.getList({
      tuKhoa: bookKeyword.value.trim(),
      trangThaiLuuThong: 'DANG_LUU_THONG',
      conSachKhaDung: 'true',
      limit: 15,
    })
    availableBooks.value = res.data?.danhSach || []
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải danh sách sách khả dụng.')
  } finally {
    loadingBooks.value = false
  }
}

async function handleSubmitLoan() {
  if (!canSubmit.value) return
  submitError.value = ''
  submitting.value = true

  try {
    const payload = {
      docGiaId: selectedReader.value._id,
      ghiChu: ghiChu.value.trim() || undefined,
      danhSachSach: selectedBooks.value.map((item) => {
        const entry = { sachId: item.book._id }
        if (item.hanTra) entry.hanTra = item.hanTra
        return entry
      }),
    }

    const res = await loanApi.create(payload)
    toastStore.success(`Lập phiếu mượn ${res.data?.maPhieuMuon || ''} thành công!`)
    router.push(`/staff/loans/${res.data._id}`)
  } catch (err) {
    submitError.value = err.response?.data?.message || 'Lập phiếu mượn thất bại.'
    toastStore.error(submitError.value)
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadSettings()
  searchReaders()
  searchBooks()
})
</script>

<template>
  <div>
    <div v-if="submitError" class="alert alert-danger py-2 px-3 small mb-3" role="alert">
      <i class="fas fa-circle-exclamation me-1"></i>{{ submitError }}
    </div>

    <div class="row g-3">
      <!-- CỘT TRÁI: CHỌN ĐỘC GIẢ & GHI CHÚ -->
      <div class="col-lg-5">
        <div class="admin-card p-3 mb-3">
          <h2 class="h6 fw-bold mb-3 pb-2 border-bottom">
            <i class="fas fa-user text-primary me-2"></i>1. Chọn Độc giả mượn sách
          </h2>

          <div class="input-group input-group-sm mb-2">
            <input
              v-model="readerKeyword"
              type="text"
              class="form-control"
              placeholder="Tìm mã ĐG, họ tên, SĐT..."
              @keyup.enter="searchReaders"
            />
            <button
              type="button"
              class="btn btn-primary"
              :disabled="loadingReaders"
              @click="searchReaders"
            >
              <i class="fas" :class="loadingReaders ? 'fa-spinner fa-spin' : 'fa-search'"></i>
            </button>
          </div>

          <div class="selector-list border rounded">
            <div v-if="loadingReaders && readerList.length === 0" class="p-3 text-center small text-muted">
              <i class="fas fa-spinner fa-spin me-1"></i>Đang tải...
            </div>
            <div v-else-if="readerList.length === 0" class="p-3 text-center small text-muted">
              Không tìm thấy độc giả đang hoạt động.
            </div>
            <button
              v-for="r in readerList"
              :key="r._id"
              type="button"
              class="selector-item"
              :class="{ 'is-selected': selectedReader?._id === r._id }"
              @click="selectedReader = r"
            >
              <div class="d-flex justify-content-between align-items-center">
                <span class="fw-semibold">{{ getReaderName(r) }}</span>
                <StatusBadge type="quyenMuon" :value="r.trangThaiQuyenMuon" />
              </div>
              <div class="small text-muted tabular-nums">
                {{ r.maDocGia }} · {{ r.dienThoai }} · Đang mượn: {{ r.soSachDangMuon || 0 }}
              </div>
            </button>
          </div>

          <!-- Thẻ tóm tắt Độc giả đã chọn -->
          <div v-if="selectedReader" class="mt-3 p-3 rounded border bg-light small">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <div>
                <div class="fw-bold text-primary fs-6">{{ getReaderName(selectedReader) }}</div>
                <div class="text-muted tabular-nums">
                  Mã ĐG: <strong>{{ selectedReader.maDocGia }}</strong> · SĐT:
                  {{ selectedReader.dienThoai }}
                </div>
              </div>
              <StatusBadge type="quyenMuon" :value="selectedReader.trangThaiQuyenMuon" />
            </div>

            <div class="d-flex justify-content-between py-1 border-top tabular-nums">
              <span class="text-muted">Số sách đang mượn / Tối đa:</span>
              <strong>
                {{ selectedReader.soSachDangMuon || 0 }} / {{ settings.soSachMuonToiDa }} quyển
              </strong>
            </div>
            <div class="d-flex justify-content-between py-1 tabular-nums">
              <span class="text-muted">Nợ phạt chưa thanh toán:</span>
              <strong
                :class="
                  (selectedReader.tongTienPhatChuaTra || 0) > 0 ? 'text-danger' : 'text-success'
                "
              >
                {{ formatCurrency(selectedReader.tongTienPhatChuaTra) }}
              </strong>
            </div>

            <div
              v-if="readerBlockReasons.length > 0"
              class="alert alert-danger py-2 px-3 mt-2 mb-0 small"
            >
              <strong class="d-block mb-1">
                <i class="fas fa-ban me-1"></i>Không thể lập phiếu cho độc giả này:
              </strong>
              <ul class="mb-0 ps-3">
                <li v-for="(reason, idx) in readerBlockReasons" :key="idx">{{ reason }}</li>
              </ul>
            </div>
          </div>

          <div class="mt-3">
            <label class="form-label">Ghi chú phiếu mượn</label>
            <textarea
              v-model="ghiChu"
              rows="2"
              class="form-control"
              placeholder="Ghi chú thêm (nếu có)..."
              :disabled="submitting"
            ></textarea>
          </div>
        </div>
      </div>

      <!-- CỘT PHẢI: CHỌN SÁCH & GIỎ MƯỢN -->
      <div class="col-lg-7">
        <!-- Tìm sách khả dụng -->
        <div class="admin-card p-3 mb-3">
          <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
            <h2 class="h6 fw-bold mb-0">
              <i class="fas fa-book text-primary me-2"></i>2. Chọn Đầu sách khả dụng
            </h2>
            <span class="small text-muted">
              Hạn trả mặc định: <strong>{{ settings.soNgayMuonMacDinh }} ngày</strong>
            </span>
          </div>

          <div class="input-group input-group-sm mb-2">
            <input
              v-model="bookKeyword"
              type="text"
              class="form-control"
              placeholder="Tìm mã sách, tên sách, tác giả..."
              @keyup.enter="searchBooks"
            />
            <button
              type="button"
              class="btn btn-primary"
              :disabled="loadingBooks"
              @click="searchBooks"
            >
              <i class="fas" :class="loadingBooks ? 'fa-spinner fa-spin' : 'fa-search'"></i>
            </button>
          </div>

          <div class="table-responsive" style="max-height: 250px; overflow-y: auto">
            <table class="table table-sm table-bordered table-admin mb-0">
              <thead>
                <tr>
                  <th style="width: 85px">Mã sách</th>
                  <th>Tên sách & Tác giả</th>
                  <th class="text-center" style="width: 85px">Khả dụng</th>
                  <th class="text-center" style="width: 95px">Chọn</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="loadingBooks && availableBooks.length === 0">
                  <td colspan="4" class="text-center py-3 text-muted small">Đang tải sách...</td>
                </tr>
                <tr v-else-if="availableBooks.length === 0">
                  <td colspan="4" class="text-center py-3 text-muted small">
                    Không có đầu sách khả dụng phù hợp.
                  </td>
                </tr>
                <tr v-for="book in availableBooks" :key="book._id">
                  <td class="fw-semibold tabular-nums small">{{ book.maSach }}</td>
                  <td class="small">
                    <div class="fw-semibold">{{ book.tenSach }}</div>
                    <div class="text-muted">{{ book.nguonGocTacGia }}</div>
                  </td>
                  <td class="text-center fw-bold text-success tabular-nums small">
                    {{ book.soQuyenKhaDung }}
                  </td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn btn-sm py-0 px-2"
                      :class="isBookSelected(book._id) ? 'btn-secondary' : 'btn-success'"
                      :disabled="isBookSelected(book._id)"
                      @click="addBook(book)"
                    >
                      <template v-if="isBookSelected(book._id)">Đã chọn</template>
                      <template v-else><i class="fas fa-plus me-1"></i>Thêm</template>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Giỏ sách mượn -->
        <div class="admin-card overflow-hidden">
          <div class="p-3 border-bottom d-flex justify-content-between align-items-center bg-light">
            <h2 class="h6 fw-bold mb-0">
              <i class="fas fa-list-check text-primary me-2"></i>Danh sách sách trong phiếu
              <span class="badge bg-primary ms-1 tabular-nums">{{ selectedBooks.length }}</span>
            </h2>
            <span v-if="isOverQuota" class="badge bg-danger">
              Vượt quá hạn mức cho phép ({{ remainingQuota }} quyển)
            </span>
          </div>

          <div class="table-responsive">
            <table class="table table-bordered table-admin mb-0">
              <thead>
                <tr>
                  <th class="text-center" style="width: 48px">STT</th>
                  <th>Đầu sách</th>
                  <th style="width: 175px">Hạn trả (tùy chọn)</th>
                  <th class="text-center" style="width: 64px">Xóa</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="selectedBooks.length === 0">
                  <td colspan="4" class="text-center py-4 text-muted small">
                    Chưa có cuốn sách nào được chọn. Hãy bấm <strong>+ Thêm</strong> ở bảng trên.
                  </td>
                </tr>
                <tr v-for="(item, idx) in selectedBooks" :key="item.book._id">
                  <td class="text-center tabular-nums">{{ idx + 1 }}</td>
                  <td>
                    <div class="fw-semibold">{{ item.book.tenSach }}</div>
                    <small class="text-muted tabular-nums">{{ item.book.maSach }}</small>
                  </td>
                  <td>
                    <input
                      v-model="item.hanTra"
                      type="date"
                      class="form-control form-control-sm"
                      :min="todayIso"
                      title="Để trống sẽ tự tính theo số ngày mượn mặc định"
                    />
                  </td>
                  <td class="text-center">
                    <button
                      type="button"
                      class="btn btn-icon-sm btn-danger"
                      title="Xóa khỏi phiếu"
                      @click="removeBook(item.book._id)"
                    >
                      <i class="fas fa-trash"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Footer Action Bar -->
          <div class="p-3 border-top bg-light d-flex justify-content-between align-items-center gap-2">
            <RouterLink to="/staff/loans" class="btn btn-outline-secondary">
              <i class="fas fa-arrow-left me-1"></i>Quay lại danh sách
            </RouterLink>

            <button
              type="button"
              class="btn btn-primary"
              :disabled="!canSubmit"
              @click="handleSubmitLoan"
            >
              <i class="fas me-1" :class="submitting ? 'fa-spinner fa-spin' : 'fa-check'"></i>
              {{ submitting ? 'Đang lập phiếu...' : 'Xác nhận lập phiếu mượn' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.selector-list {
  max-height: 220px;
  overflow-y: auto;
  background: #ffffff;
}

.selector-item {
  width: 100%;
  text-align: left;
  background: #ffffff;
  border: none;
  border-bottom: 1px solid var(--border-color);
  padding: 9px 12px;
  cursor: pointer;
  transition: background-color 0.15s;
}

.selector-item:last-child {
  border-bottom: none;
}

.selector-item:hover {
  background-color: #f0f7fc;
}

.selector-item.is-selected {
  background-color: #e3f2fd;
  box-shadow: inset 3px 0 0 var(--color-primary);
}
</style>
