/**
 * Bảng ánh xạ Enum Backend (UPPER_SNAKE_CASE) -> Nhãn tiếng Việt có dấu & màu Badge
 * Tuân thủ docs/frontend/FRONTEND.md và docs/frontend/UI_DESIGN.md
 */

export const VAI_TRO_MAP = {
  QUAN_TRI: { label: 'Quản trị viên', variant: 'admin' },
  THU_THU: { label: 'Thủ thư', variant: 'primary' },
  DOC_GIA: { label: 'Độc giả', variant: 'success' },
}

export const TRANG_THAI_TAI_KHOAN_MAP = {
  HOAT_DONG: { label: 'Đang hoạt động', variant: 'success' },
  BI_KHOA: { label: 'Đã bị khóa', variant: 'danger' },
  CHO_XAC_MINH: { label: 'Chờ xác minh', variant: 'warning' },
}

export const TRANG_THAI_QUYEN_MUON_MAP = {
  DUOC_MUON: { label: 'Được phép mượn', variant: 'success' },
  BI_HAN_CHE: { label: 'Bị hạn chế mượn', variant: 'danger' },
}

export const TRANG_THAI_HO_SO_MAP = {
  HOAT_DONG: { label: 'Đang hoạt động', variant: 'success' },
  NGUNG_HOAT_DONG: { label: 'Ngừng hoạt động', variant: 'secondary' },
}

export const TRANG_THAI_LAM_VIEC_MAP = {
  DANG_LAM_VIEC: { label: 'Đang làm việc', variant: 'success' },
  NGHI_VIEC: { label: 'Đã nghỉ việc', variant: 'secondary' },
}

export const TRANG_THAI_LUU_THONG_MAP = {
  DANG_LUU_THONG: { label: 'Đang lưu thông', variant: 'success' },
  TAM_NGUNG: { label: 'Tạm ngưng', variant: 'warning' },
  NGUNG_LUU_THONG: { label: 'Ngừng lưu thông', variant: 'secondary' },
}

export const TRANG_THAI_PHIEU_MUON_MAP = {
  DANG_MO: { label: 'Đang mở', variant: 'primary' },
  HOAN_TAT: { label: 'Đã hoàn tất', variant: 'success' },
  DA_HUY: { label: 'Đã hủy', variant: 'secondary' },
}

export const TRANG_THAI_CHI_TIET_MUON_MAP = {
  DANG_MUON: { label: 'Đang mượn', variant: 'primary' },
  QUA_HAN: { label: 'Đang quá hạn', variant: 'danger' },
  DA_TRA_DUNG_HAN: { label: 'Đã trả đúng hạn', variant: 'success' },
  DA_TRA_TRE: { label: 'Đã trả trễ', variant: 'warning' },
  HU_HONG: { label: 'Sách hư hỏng', variant: 'danger' },
  MAT_SACH: { label: 'Mất sách', variant: 'dark-danger' },
  DA_XU_LY: { label: 'Đã xử lý xong', variant: 'secondary' },
}

export const TINH_TRANG_KHI_TRA_MAP = {
  NGUYEN_VEN: { label: 'Nguyên vẹn', variant: 'success' },
  HU_HONG_NHE: { label: 'Hư hỏng nhẹ', variant: 'warning' },
  HU_HONG_NANG: { label: 'Hư hỏng nặng', variant: 'danger' },
  MAT: { label: 'Mất sách', variant: 'dark-danger' },
}

export const LOAI_PHAT_MAP = {
  TRA_TRE: { label: 'Phạt trả trễ', variant: 'warning' },
  HU_HONG: { label: 'Bồi thường hư hỏng', variant: 'danger' },
  MAT_SACH: { label: 'Bồi thường mất sách', variant: 'dark-danger' },
}

export const TRANG_THAI_KHOAN_PHAT_MAP = {
  CHUA_THANH_TOAN: { label: 'Chưa thanh toán', variant: 'danger' },
  THANH_TOAN_MOT_PHAN: { label: 'Thanh toán một phần', variant: 'warning' },
  DA_THANH_TOAN: { label: 'Đã thanh toán', variant: 'success' },
  DUOC_MIEN: { label: 'Được miễn phạt', variant: 'info' },
  DA_HUY: { label: 'Đã hủy', variant: 'secondary' },
}

export const PHAI_OPTIONS = [
  { value: 'NAM', label: 'Nam' },
  { value: 'NU', label: 'Nữ' },
  { value: 'KHAC', label: 'Khác' },
]

export const ENUM_MAPS = {
  vaiTro: VAI_TRO_MAP,
  taiKhoan: TRANG_THAI_TAI_KHOAN_MAP,
  quyenMuon: TRANG_THAI_QUYEN_MUON_MAP,
  hoSo: TRANG_THAI_HO_SO_MAP,
  lamViec: TRANG_THAI_LAM_VIEC_MAP,
  luuThong: TRANG_THAI_LUU_THONG_MAP,
  phieuMuon: TRANG_THAI_PHIEU_MUON_MAP,
  chiTietMuon: TRANG_THAI_CHI_TIET_MUON_MAP,
  tinhTrangKhiTra: TINH_TRANG_KHI_TRA_MAP,
  loaiPhat: LOAI_PHAT_MAP,
  khoanPhat: TRANG_THAI_KHOAN_PHAT_MAP,
}
