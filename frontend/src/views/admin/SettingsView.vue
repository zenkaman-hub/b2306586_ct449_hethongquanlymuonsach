<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { systemApi } from '@/api/system.api'
import { useToastStore } from '@/stores/toast.store'
import { formatDateTime } from '@/utils/format'

const toastStore = useToastStore()

const loading = ref(false)
const saving = ref(false)
const lastUpdated = ref(null)
const errorMessage = ref('')
const originalSnapshot = ref('')

const form = reactive({
  soNgayMuonMacDinh: 14,
  soSachMuonToiDa: 5,
  soLanGiaHanToiDa: 1,
  soNgayGiaHanMoiLan: '',
  soNgayNhacTraTruocHan: '',
  tienPhatTraTreMoiNgay: 2000,
  tyLeBoiThuongSachMat: '',
  tyLeBoiThuongSachHuHong: '',
  nguongSoNgayQuaHanKhoaMuon: '',
  hanCheMuonKhiCoViPham: true,
  cachCapTaiKhoanDocGia: 'TU_DANG_KY_VA_NHAN_VIEN_TAO',
  yeuCauXacMinhTaiKhoanDocGia: false,
  yeuCauDienThoaiDuyNhat: true,
  choPhepDatTruoc: false,
})

const lyDo = ref('')

function nullableVal(v) {
  return v === null || v === undefined ? '' : v
}

function fillForm(data) {
  form.soNgayMuonMacDinh = Number(data?.soNgayMuonMacDinh ?? 14)
  form.soSachMuonToiDa = Number(data?.soSachMuonToiDa ?? 5)
  form.soLanGiaHanToiDa = Number(data?.soLanGiaHanToiDa ?? 1)
  form.soNgayGiaHanMoiLan = nullableVal(data?.soNgayGiaHanMoiLan)
  form.soNgayNhacTraTruocHan = nullableVal(data?.soNgayNhacTraTruocHan)
  form.tienPhatTraTreMoiNgay = Number(data?.tienPhatTraTreMoiNgay ?? 2000)
  form.tyLeBoiThuongSachMat = nullableVal(data?.tyLeBoiThuongSachMat)
  form.tyLeBoiThuongSachHuHong = nullableVal(data?.tyLeBoiThuongSachHuHong)
  form.nguongSoNgayQuaHanKhoaMuon = nullableVal(data?.nguongSoNgayQuaHanKhoaMuon)
  form.hanCheMuonKhiCoViPham = Boolean(data?.hanCheMuonKhiCoViPham ?? true)
  form.cachCapTaiKhoanDocGia = data?.cachCapTaiKhoanDocGia || 'TU_DANG_KY_VA_NHAN_VIEN_TAO'
  form.yeuCauXacMinhTaiKhoanDocGia = Boolean(data?.yeuCauXacMinhTaiKhoanDocGia ?? false)
  form.yeuCauDienThoaiDuyNhat = Boolean(data?.yeuCauDienThoaiDuyNhat ?? true)
  form.choPhepDatTruoc = Boolean(data?.choPhepDatTruoc ?? false)
  lastUpdated.value = data?.ngayCapNhat || null
  originalSnapshot.value = JSON.stringify(form)
}

const isDirty = computed(() => JSON.stringify(form) !== originalSnapshot.value)
const canSave = computed(() => isDirty.value && Boolean(lyDo.value.trim()) && !saving.value)

async function loadSettings() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await systemApi.getSettings()
    fillForm(res.data)
    lyDo.value = ''
  } catch (err) {
    toastStore.error(err.response?.data?.message || 'Không thể tải cấu hình thư viện.')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  if (!originalSnapshot.value) return
  Object.assign(form, JSON.parse(originalSnapshot.value))
  lyDo.value = ''
  errorMessage.value = ''
}

function toNullableNumber(v) {
  if (v === '' || v === null || v === undefined) return null
  return Number(v)
}

async function handleSave() {
  errorMessage.value = ''
  if (!lyDo.value.trim()) {
    errorMessage.value = 'Vui lòng nhập lý do cập nhật cấu hình (bắt buộc ghi nhật ký BR-12).'
    return
  }

  saving.value = true
  try {
    const payload = {
      soNgayMuonMacDinh: Number(form.soNgayMuonMacDinh),
      soSachMuonToiDa: Number(form.soSachMuonToiDa),
      soLanGiaHanToiDa: Number(form.soLanGiaHanToiDa),
      soNgayGiaHanMoiLan: toNullableNumber(form.soNgayGiaHanMoiLan),
      soNgayNhacTraTruocHan: toNullableNumber(form.soNgayNhacTraTruocHan),
      tienPhatTraTreMoiNgay: Number(form.tienPhatTraTreMoiNgay),
      tyLeBoiThuongSachMat: toNullableNumber(form.tyLeBoiThuongSachMat),
      tyLeBoiThuongSachHuHong: toNullableNumber(form.tyLeBoiThuongSachHuHong),
      nguongSoNgayQuaHanKhoaMuon: toNullableNumber(form.nguongSoNgayQuaHanKhoaMuon),
      hanCheMuonKhiCoViPham: form.hanCheMuonKhiCoViPham,
      cachCapTaiKhoanDocGia: form.cachCapTaiKhoanDocGia,
      yeuCauXacMinhTaiKhoanDocGia: form.yeuCauXacMinhTaiKhoanDocGia,
      yeuCauDienThoaiDuyNhat: form.yeuCauDienThoaiDuyNhat,
      choPhepDatTruoc: form.choPhepDatTruoc,
      lyDo: lyDo.value.trim(),
    }

    const res = await systemApi.updateSettings(payload)
    fillForm(res.data)
    lyDo.value = ''
    toastStore.success('Cập nhật cấu hình chính sách thư viện thành công!')
  } catch (err) {
    errorMessage.value = err.response?.data?.message || 'Cập nhật cấu hình thất bại.'
    toastStore.error(errorMessage.value)
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <div>
    <div v-if="loading && !originalSnapshot" class="admin-card p-5 text-center text-muted">
      <i class="fas fa-spinner fa-spin fa-2x text-primary mb-2"></i>
      <div>Đang tải cấu hình thư viện...</div>
    </div>

    <form v-else @submit.prevent="handleSave" novalidate>
      <div v-if="errorMessage" class="alert alert-danger py-2 px-3 small mb-3" role="alert">
        <i class="fas fa-circle-exclamation me-1"></i>{{ errorMessage }}
      </div>

      <div class="row g-3 mb-3">
        <!-- Card 1: Chính sách Mượn & Gia hạn -->
        <div class="col-lg-6">
          <div class="admin-card p-4 h-100">
            <h2 class="h6 fw-bold mb-3 pb-2 border-bottom">
              <i class="fas fa-book-reader text-primary me-2"></i>1. Chính sách Mượn & Gia hạn
            </h2>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Số ngày mượn mặc định</label>
                <input
                  v-model.number="form.soNgayMuonMacDinh"
                  type="number"
                  min="1"
                  class="form-control"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Số sách mượn tối đa / độc giả</label>
                <input
                  v-model.number="form.soSachMuonToiDa"
                  type="number"
                  min="1"
                  class="form-control"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Số lần gia hạn tối đa / cuốn</label>
                <input
                  v-model.number="form.soLanGiaHanToiDa"
                  type="number"
                  min="0"
                  class="form-control"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Số ngày gia hạn mỗi lần</label>
                <input
                  v-model="form.soNgayGiaHanMoiLan"
                  type="number"
                  min="1"
                  class="form-control"
                  placeholder="Để trống nếu linh hoạt"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Số ngày nhắc trả trước hạn</label>
                <input
                  v-model="form.soNgayNhacTraTruocHan"
                  type="number"
                  min="0"
                  class="form-control"
                  placeholder="Để trống nếu không bật"
                  :disabled="saving"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Card 2: Chính sách Phạt & Bồi thường -->
        <div class="col-lg-6">
          <div class="admin-card p-4 h-100">
            <h2 class="h6 fw-bold mb-3 pb-2 border-bottom">
              <i class="fas fa-coins text-warning me-2"></i>2. Chính sách Phạt & Bồi thường
            </h2>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Tiền phạt trả trễ / ngày (VNĐ)</label>
                <input
                  v-model.number="form.tienPhatTraTreMoiNgay"
                  type="number"
                  min="0"
                  step="500"
                  class="form-control"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Ngưỡng ngày quá hạn khóa mượn</label>
                <input
                  v-model="form.nguongSoNgayQuaHanKhoaMuon"
                  type="number"
                  min="1"
                  class="form-control"
                  placeholder="Để trống nếu không đặt"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Tỷ lệ bồi thường mất sách (hệ số)</label>
                <input
                  v-model="form.tyLeBoiThuongSachMat"
                  type="number"
                  min="0"
                  step="0.1"
                  class="form-control"
                  placeholder="VD: 1.5 (= 150% giá bìa)"
                  :disabled="saving"
                />
              </div>

              <div class="col-md-6">
                <label class="form-label">Tỷ lệ bồi thường hư hỏng (hệ số)</label>
                <input
                  v-model="form.tyLeBoiThuongSachHuHong"
                  type="number"
                  min="0"
                  step="0.1"
                  class="form-control"
                  placeholder="VD: 1.0 (= 100% giá bìa)"
                  :disabled="saving"
                />
              </div>

              <div class="col-12">
                <div class="form-check form-switch">
                  <input
                    id="swRestrictViolation"
                    v-model="form.hanCheMuonKhiCoViPham"
                    type="checkbox"
                    class="form-check-input"
                    :disabled="saving"
                  />
                  <label for="swRestrictViolation" class="form-check-label">
                    Tự động hạn chế mượn mới khi độc giả có khoản phạt chưa thanh toán hoặc sách quá
                    hạn
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Card 3: Chính sách Tài khoản Độc giả & Xác nhận lưu -->
      <div class="admin-card p-4">
        <h2 class="h6 fw-bold mb-3 pb-2 border-bottom">
          <i class="fas fa-user-gear text-primary me-2"></i>3. Chính sách Tài khoản Độc giả & Xác
          nhận thay đổi
        </h2>

        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label">Cách cấp tài khoản Độc giả</label>
            <select
              v-model="form.cachCapTaiKhoanDocGia"
              class="form-select"
              :disabled="saving"
            >
              <option value="TU_DANG_KY_VA_NHAN_VIEN_TAO">
                Cho phép tự đăng ký & Nhân viên tạo tại quầy
              </option>
              <option value="CHI_NHAN_VIEN_TAO">Chỉ cho phép Nhân viên tạo tại quầy</option>
              <option value="CHI_TU_DANG_KY">Chỉ cho phép Độc giả tự đăng ký</option>
            </select>
          </div>

          <div class="col-md-6 d-flex flex-column justify-content-center gap-2">
            <div class="form-check form-switch">
              <input
                id="swUniquePhone"
                v-model="form.yeuCauDienThoaiDuyNhat"
                type="checkbox"
                class="form-check-input"
                :disabled="saving"
              />
              <label for="swUniquePhone" class="form-check-label">
                Yêu cầu số điện thoại độc giả duy nhất
              </label>
            </div>

            <div class="form-check form-switch">
              <input
                id="swVerifyReader"
                v-model="form.yeuCauXacMinhTaiKhoanDocGia"
                type="checkbox"
                class="form-check-input"
                :disabled="saving"
              />
              <label for="swVerifyReader" class="form-check-label">
                Yêu cầu xác minh tài khoản độc giả trước khi hoạt động
              </label>
            </div>

            <div class="form-check form-switch">
              <input
                id="swReserve"
                v-model="form.choPhepDatTruoc"
                type="checkbox"
                class="form-check-input"
                :disabled="saving"
              />
              <label for="swReserve" class="form-check-label">Cho phép đặt trước sách</label>
            </div>
          </div>
        </div>

        <div class="border-top pt-3">
          <label class="form-label">
            Lý do cập nhật cấu hình <span class="text-danger">*</span>
          </label>
          <textarea
            v-model="lyDo"
            rows="2"
            class="form-control"
            placeholder="Bắt buộc nhập lý do thay đổi để ghi vào nhật ký hệ thống (BR-12)..."
            :disabled="saving"
          ></textarea>
        </div>

        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4 pt-3 border-top">
          <div class="small text-muted tabular-nums">
            <i class="fas fa-clock me-1"></i>
            Cập nhật lần cuối: <strong>{{ formatDateTime(lastUpdated) }}</strong>
          </div>

          <div class="d-flex gap-2">
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="!isDirty || saving"
              @click="resetForm"
            >
              <i class="fas fa-rotate-left me-1"></i>Khôi phục giá trị hiện tại
            </button>

            <button type="submit" class="btn btn-primary" :disabled="!canSave">
              <i class="fas me-1" :class="saving ? 'fa-spinner fa-spin' : 'fa-floppy-disk'"></i>
              {{ saving ? 'Đang lưu...' : 'Lưu cấu hình' }}
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>
