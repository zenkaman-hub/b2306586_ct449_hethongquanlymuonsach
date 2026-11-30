# STRUCTURE.md — Cấu trúc thư mục & Danh mục chức năng

> **Dự án:** WEBQUANLYMUONSACH — Website quản lý thư viện và nghiệp vụ mượn trả sách  
> **Thư mục gốc:** `b2306586_ct449_hethongquanlymuonsach/`  
> **Cập nhật lần cuối:** `2026-11-22`  
> **Quy ước:** Mỗi khi thêm/sửa/xóa file hoặc hàm quan trọng, cần cập nhật lại bảng chú thích tương ứng trong tài liệu này. Toàn bộ tên collection, tên trường và giá trị Enum tuân thủ chuẩn tiếng Việt không dấu theo `docs/backend/db.md`.

---

## 1. Sơ đồ cây thư mục tổng quan

```text
b2306586_ct449_hethongquanlymuonsach/
├── AGENTS.md                   # Điểm đọc đầu tiên & bảng định tuyến context cho AI Agent
├── README.md                   # Hướng dẫn cài đặt và chạy dự án
├── .gitignore                  # Danh sách file/thư mục bỏ qua khi commit Git
│
├── database/                   # Script khởi tạo CSDL MongoDB độc lập
│   └── khoi_tao_csdl.js        # Script tạo 9 collection, $jsonSchema và indexes (idempotent)
│
├── docs/                       # Tài liệu kỹ thuật, thiết kế & kiểm thử
│   ├── PROJECT.md              # Tài liệu định hướng nghiệp vụ và quy tắc cho AI Agent
│   ├── PLAN.md                 # Kế hoạch phát triển dự án trong 3 ngày
│   ├── STRUCTURE.md            # Tài liệu cấu trúc thư mục và chú thích hàm (file này)
│   ├── backend/                # Thư mục tài liệu dành cho Backend
│   │   ├── BACKEND.md          # Quy tắc kiến trúc 4 tầng & hướng dẫn cho AI Agent Backend
│   │   ├── db.md               # Thiết kế chi tiết 9 collection MongoDB
│   │   ├── API.md              # Quy ước chung, mục lục API theo module và tài khoản seed
│   │   ├── api/                # Đặc tả chi tiết RESTful API tách riêng theo 8 module
│   │   └── KiemthuAPI/         # Collection kiểm thử API trên Postman
│   └── frontend/               # Thư mục tài liệu dành cho Frontend
│       ├── FRONTEND.md         # Quy tắc code, kiến trúc FE & bảng ánh xạ API cho AI Agent Frontend
│       └── UI_DESIGN.md        # Đặc tả chi tiết giao diện, button, hiệu ứng active cho 4 nhóm người dùng
│
├── backend/                    # Server API (Node.js + Express.js + MongoDB, CommonJS)
│   ├── .env                    # Biến môi trường thực tế (không commit)
│   ├── .env.example            # Mẫu cấu hình biến môi trường
│   ├── package.json            # Danh sách thư viện và scripts chạy Backend
│   └── src/
│       ├── app.js              # Khởi tạo ứng dụng Express, middleware và gắn routes
│       ├── server.js           # Điểm khởi chạy server và kết nối MongoDB
│       ├── config/             # Cấu hình kết nối DB, biến môi trường
│       ├── constants/          # Các hằng số, Enum trạng thái và tên collection (enums.js)
│       ├── middlewares/        # Xác thực (JWT), phân quyền (3 vai trò), xử lý lỗi chung
│       ├── models/             # 9 Mongoose Schema & Model khớp với docs/backend/db.md
│       ├── routes/             # Định tuyến các endpoint RESTful API
│       ├── controllers/        # Tiếp nhận request, gọi service, chuẩn hóa response
│       ├── services/           # Chứa toàn bộ logic nghiệp vụ & transaction
│       ├── validators/         # Kiểm tra hợp lệ dữ liệu đầu vào (request body/params)
│       ├── utils/              # Các hàm tiện ích dùng chung (AppError.js, seed.js)
│       └── tests/              # Kiểm thử luồng chính và các trường hợp ngoại lệ
│
└── frontend/                   # Giao diện người dùng (Vue.js + Vite + Pinia + Vue Router)
    ├── .env                    # Biến môi trường thực tế (không commit)
    ├── .env.example            # Mẫu cấu hình biến môi trường (VITE_API_BASE_URL)
    ├── package.json            # Danh sách thư viện và scripts chạy Frontend
    └── src/
        ├── main.js             # Điểm khởi chạy ứng dụng Vue
        ├── App.vue             # Component gốc
        ├── api/                # Cấu hình Axios và các module gọi REST API
        ├── router/             # Cấu hình định tuyến và bảo vệ route theo vai trò
        ├── stores/             # Quản lý state toàn cục bằng Pinia
        ├── layouts/            # Khung giao diện chung (Admin/Librarian, Reader, Auth)
        ├── components/         # Component giao diện tái sử dụng
        ├── views/              # Các trang màn hình chia theo nhóm vai trò
        │   ├── auth/           # Đăng nhập, đăng ký, đổi mật khẩu
        │   ├── admin/          # Quản lý nhân viên, cấu hình chính sách
        │   ├── librarian/      # Quản lý sách, NXB, độc giả, mượn/trả, phạt, thống kê
        │   └── reader/         # Tra cứu sách, lịch sử mượn, hồ sơ cá nhân
        └── utils/              # Hàm hỗ trợ hiển thị (format ngày, tiền tệ, nhãn trạng thái)
```

---

## 2. Chú thích chi tiết: Thư mục gốc & `docs/`

| File / Thư mục | Vai trò / Mục đích | Ghi chú cập nhật |
| :--- | :--- | :--- |
| `AGENTS.md` | Điểm đọc đầu tiên, quy ước code & bảng định tuyến context cho AI Agent | Mới tạo (chống quá tải ngữ cảnh) |
| `database/khoi_tao_csdl.js` | Script MongoDB khởi tạo 9 collection, `$jsonSchema` và indexes (idempotent) | Tách từ `docs/backend/db.md` |
| `docs/PROJECT.md` | Đặc tả nghiệp vụ, phân quyền 3 vai trò và quy tắc làm việc | Tài liệu gốc |
| `docs/PLAN.md` | Kế hoạch chia task theo 3 ngày (D1, D2, D3) | Tài liệu gốc |
| `docs/STRUCTURE.md` | Mô tả cấu trúc thư mục và danh mục file/hàm | Cập nhật liên tục |
| `docs/backend/BACKEND.md` | Quy tắc kiến trúc 4 tầng, chuẩn dữ liệu & nghiệp vụ cho AI Agent Backend | Mới tạo |
| `docs/backend/db.md` | Chi tiết schema, index, quan hệ 9 collection MongoDB | Chuẩn dữ liệu duy nhất |
| `docs/backend/API.md` | Quy ước chung, mục lục API theo module & tài khoản seed | Hub dẫn tới `docs/backend/api/` |
| `docs/backend/api/` | Đặc tả chi tiết 8 module API (`auth`, `publishers`, `books`, `readers`, `employees`, `loans`, `fines`, `system`) | Tách theo module để tránh conflict |
| `docs/backend/KiemthuAPI/` | Bộ Postman Collection kiểm thử API theo từng module | Đã hoàn thiện |
| `docs/frontend/FRONTEND.md` | Quy tắc code Frontend, kiến trúc `frontend/`, luồng màn hình & ánh xạ API | Chuẩn quy tắc cho AI Frontend |
| `docs/frontend/UI_DESIGN.md` | Đặc tả chi tiết giao diện, hệ thống nút bấm, hiệu ứng active cho 4 nhóm người dùng | Mới tạo |

---

## 3. Chú thích chi tiết: `backend/`

### 3.1. File khởi chạy (`backend/src/`)

| File | Chức năng chính | Các hàm / biến quan trọng | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/app.js` | Khởi tạo Express, cấu hình CORS, JSON parser, gắn `/api/auth`, `notFoundHandler`, `errorHandler` | `app`, `GET /api/health` | Đã cập nhật D1-05 |
| `src/server.js` | Nạp biến môi trường `.env`, kết nối MongoDB, bật server | `mongoose.connect()`, `app.listen()` | Đã khởi tạo |

### 3.2. Cấu hình & Hằng số (`config/`, `constants/`)

| Đường dẫn file | Chức năng chính | Các hàm / hằng số chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/constants/enums.js` | Định nghĩa toàn bộ Enum (`UPPER_SNAKE_CASE` tiếng Việt không dấu) và tên 9 collection theo `docs/backend/db.md` | `VAI_TRO`, `TRANG_THAI_TAI_KHOAN`, `PHAI`, `TRANG_THAI_QUYEN_MUON`, `TRANG_THAI_HO_SO_DOC_GIA`, `TRANG_THAI_LAM_VIEC`, `TRANG_THAI_NXB`, `TRANG_THAI_LUU_THONG_SACH`, `TRANG_THAI_PHIEU_MUON`, `TRANG_THAI_CHI_TIET_MUON`, `TINH_TRANG_KHI_TRA`, `LOAI_PHAT`, `TRANG_THAI_KHOAN_PHAT`, `HANH_DONG_NHAT_KY`, `CACH_CAP_TAI_KHOAN_DOC_GIA`, `MA_CAU_HINH`, `TEN_COLLECTION` | Hoàn thành D1-02 |

### 3.3. Middlewares (`middlewares/`)

| Đường dẫn file | Chức năng chính | Các hàm chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/middlewares/auth.middleware.js` | Xác thực JWT Bearer token, kiểm tra tài khoản bị khóa (`BR-03`) và phân quyền 3 vai trò (`QUAN_TRI`, `THU_THU`, `DOC_GIA`) | `authenticate(req, res, next)`, `authorize(...dsVaiTroChoPhep)` | Hoàn thành D1-05 |
| `src/middlewares/error.middleware.js` | Bắt lỗi 404 route không tồn tại và chuẩn hóa mọi lỗi hệ thống/Mongoose/JWT về JSON thống nhất | `notFoundHandler(req, res, next)`, `errorHandler(err, req, res, next)` | Hoàn thành D1-05 |

### 3.4. Models (`models/`)

| Đường dẫn file | Collection MongoDB | Trường / Index / Method đáng chú ý | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/models/taiKhoan.model.js` | `tai_khoan` | Trường: `tenDangNhap`, `email`, `matKhauHash`, `vaiTro`, `trangThai`, `lyDoKhoa`, `ngayKhoa`, `nguoiKhoaId`, `lanDangNhapCuoi`, `ngayDoiMatKhauCuoi`, `ngayTao`, `ngayCapNhat`. Indexes: `{ tenDangNhap: 1 }` (unique), `{ email: 1 }` (unique, sparse), `{ vaiTro: 1, trangThai: 1 }`. | Hoàn thành D1-02 |
| `src/models/docGia.model.js` | `doc_gia` | Trường: `taiKhoanId`, `maDocGia`, `hoLot`, `ten`, `ngaySinh`, `phai`, `diaChi`, `dienThoai`, `trangThaiQuyenMuon`, `lyDoHanCheMuon`, `soSachDangMuon`, `tongTienPhatChuaTra`, `trangThaiHoSo`, `nguoiTaoId`, `nguoiCapNhatId`, `ngayTao`, `ngayCapNhat`. Indexes: `{ taiKhoanId: 1 }` (unique), `{ maDocGia: 1 }` (unique), `{ dienThoai: 1 }`, `{ hoLot: 1, ten: 1 }`, `{ trangThaiQuyenMuon: 1, trangThaiHoSo: 1 }`. | Hoàn thành D1-02 |
| `src/models/nhanVien.model.js` | `nhan_vien` | Trường: `taiKhoanId`, `msnv`, `hoTenNV`, `chucVu`, `diaChi`, `soDienThoai`, `trangThaiLamViec`, `nguoiTaoId`, `nguoiCapNhatId`, `ngayTao`, `ngayCapNhat`. Indexes: `{ taiKhoanId: 1 }` (unique), `{ msnv: 1 }` (unique), `{ trangThaiLamViec: 1 }`. | Hoàn thành D1-02 |
| `src/models/nhaXuatBan.model.js` | `nha_xuat_ban` | Trường: `maNXB`, `tenNXB`, `diaChi`, `trangThai`, `nguoiTaoId`, `nguoiCapNhatId`, `ngayTao`, `ngayCapNhat`. Indexes: `{ maNXB: 1 }` (unique), `{ tenNXB: 1 }`, `{ trangThai: 1 }`. | Hoàn thành D1-02 |
| `src/models/sach.model.js` | `sach` | Trường: `maSach`, `tenSach`, `donGia`, `tongSoQuyen`, `soQuyenDangMuon`, `soQuyenHuHong`, `soQuyenKhaDung`, `soQuyenDaMat`, `namXuatBan`, `nhaXuatBanId`, `maNXB`, `nguonGocTacGia`, `trangThaiLuuThong`, `nguoiTaoId`, `nguoiCapNhatId`, `ngayTao`, `ngayCapNhat`. Indexes: `{ maSach: 1 }` (unique), `{ nhaXuatBanId: 1 }`, `{ trangThaiLuuThong: 1, soQuyenKhaDung: 1 }`, `{ tenSach: "text", nguonGocTacGia: "text" }` (`default_language: "none"`). | Hoàn thành D1-02 |
| `src/models/phieuMuon.model.js` | `phieu_muon` | Trường: `maPhieuMuon`, `docGiaId`, `maDocGia`, `nhanVienLapId`, `ngayMuon`, `trangThai`, `ghiChu`, `chiTietMuon` (nhúng mảng sách mượn & `lichSuGiaHan`), `nguoiHuyId`, `ngayHuy`, `lyDoHuy`, `ngayTao`, `ngayCapNhat`. Indexes: `{ maPhieuMuon: 1 }` (unique), `{ docGiaId: 1, ngayMuon: -1 }`, `{ trangThai: 1, ngayMuon: -1 }`, `{ "chiTietMuon.sachId": 1, "chiTietMuon.trangThai": 1 }`, `{ "chiTietMuon.trangThai": 1, "chiTietMuon.hanTra": 1 }`. | Hoàn thành D1-02 |
| `src/models/khoanPhat.model.js` | `khoan_phat` | Trường: `maKhoanPhat`, `docGiaId`, `phieuMuonId`, `chiTietMuonId`, `loaiPhat`, `soNgayTre`, `mucPhatApDung`, `soTienPhat`, `soTienDaThanhToan`, `trangThai`, `lyDo`, `nguoiTaoId`, `nguoiXuLyId`, `ngayXuLy`, `ghiChuXuLy`, `ngayTao`, `ngayCapNhat`. Indexes: `{ maKhoanPhat: 1 }` (unique), `{ docGiaId: 1, trangThai: 1 }`, `{ phieuMuonId: 1, chiTietMuonId: 1 }`. | Hoàn thành D1-02 |
| `src/models/nhatKyHeThong.model.js` | `nhat_ky_he_thong` | Trường: `hanhDong`, `doiTuongCollection`, `doiTuongId`, `nguoiThucHienId`, `vaiTroNguoiThucHien`, `duLieuTruoc`, `duLieuSau`, `lyDo`, `thoiDiem`. Indexes: `{ doiTuongCollection: 1, doiTuongId: 1, thoiDiem: -1 }`, `{ nguoiThucHienId: 1, thoiDiem: -1 }`, `{ hanhDong: 1, thoiDiem: -1 }`. | Hoàn thành D1-02 |
| `src/models/cauHinhThuVien.model.js` | `cau_hinh_thu_vien` | Trường: `maCauHinh` (`"MAC_DINH"`), các tham số cấu hình chính sách mượn trả (`PENDING DECISION`), `nguoiCapNhatId`, `ngayCapNhat`. Index: `{ maCauHinh: 1 }` (unique). | Hoàn thành D1-02 |
| `src/models/index.js` | — | Export tập trung 9 Mongoose Models | Hoàn thành D1-02 |

### 3.5. Routes (`routes/`)

| Đường dẫn file | Nhóm API (Base URL) | Các endpoint chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/routes/auth.route.js` | `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `PUT /change-password`, `GET /me` | Hoàn thành D1-05 |
| `src/routes/nhaXuatBan.route.js` | `/api/publishers` (và `/api/nha-xuat-ban`) | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id` | Hoàn thành D1-06 (NXB) |
| `src/routes/sach.route.js` | `/api/books` (và `/api/sach`) | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/inventory`, `PATCH /:id/status`, `DELETE /:id` | Hoàn thành D1-06 (Sách) |
| `src/routes/docGia.route.js` | `/api/readers` (và `/api/doc-gia`) | `GET /me`, `PUT /me`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/borrowing-status`, `PATCH /:id/account-status`, `PATCH /:id/profile-status`, `DELETE /:id` | Hoàn thành D1-06 (Độc giả) |
| `src/routes/nhanVien.route.js` | `/api/employees` (và `/api/nhan-vien`) | `GET /me`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/work-status`, `PATCH /:id/account-status`, `DELETE /:id` | Hoàn thành D1-06 (Nhân viên) |
| `src/routes/phieuMuon.route.js` | `/api/loans` (và `/api/phieu-muon`) | `GET /my-history`, `GET /overdue-items`, `GET /`, `GET /:id`, `POST /`, `POST /:id/return`, `POST /:id/extend`, `PATCH /:id/cancel` | Hoàn thành D2-02..D2-05 (Mượn/Trả) |
| `src/routes/khoanPhat.route.js` | `/api/fines` (và `/api/khoan-phat`) | `GET /my-fines`, `GET /`, `GET /:id`, `POST /:id/pay`, `PATCH /:id/waive`, `PATCH /:id/cancel` | Hoàn thành D2-04..D2-05 (Khoản phạt) |
| `src/routes/heThong.route.js` | `/api/settings`, `/api/audit-logs`, `/api/dashboard` (và `/api/cau-hinh`, `/api/nhat-ky`, `/api/thong-ke`) | `GET /settings`, `PUT /settings`, `GET /audit-logs`, `GET /audit-logs/:id`, `GET /dashboard/summary` | Hoàn thành Cấu hình, Nhật ký & Dashboard |

### 3.6. Controllers (`controllers/`)

| Đường dẫn file | Phụ trách nghiệp vụ | Các hàm handler chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/controllers/auth.controller.js` | Xác thực & tài khoản cá nhân | `dangKy`, `dangNhap`, `dangXuat`, `doiMatKhau`, `layThongTinMe` | Hoàn thành D1-05 |
| `src/controllers/nhaXuatBan.controller.js` | Quản lý Nhà xuất bản | `layDanhSach`, `layChiTiet`, `taoMoi`, `capNhat`, `doiTrangThai`, `xoa` | Hoàn thành D1-06 (NXB) |
| `src/controllers/sach.controller.js` | Quản lý Đầu sách & Tồn kho | `layDanhSach`, `layChiTiet`, `taoMoi`, `capNhat`, `dieuChinhTonKho`, `doiTrangThai`, `xoa` | Hoàn thành D1-06 (Sách) |
| `src/controllers/docGia.controller.js` | Quản lý Hồ sơ & Tài khoản Độc giả | `layHoSoCaNhan`, `capNhatHoSoCaNhan`, `layDanhSach`, `layChiTiet`, `taoMoi`, `capNhat`, `doiTrangThaiQuyenMuon`, `doiTrangThaiTaiKhoan`, `doiTrangThaiHoSo`, `xoa` | Hoàn thành D1-06 (Độc giả) |
| `src/controllers/nhanVien.controller.js` | Quản lý Hồ sơ & Tài khoản Nhân viên (`QUAN_TRI`) | `layHoSoCaNhan`, `layDanhSach`, `layChiTiet`, `taoMoi`, `capNhat`, `doiTrangThaiLamViec`, `doiTrangThaiTaiKhoan`, `xoa` | Hoàn thành D1-06 (Nhân viên) |
| `src/controllers/phieuMuon.controller.js` | Quản lý Phiếu mượn, Trả sách, Gia hạn & Quá hạn | `layLichSuCaNhan`, `layDanhSachSachQuaHan`, `layDanhSach`, `layChiTiet`, `lapPhieuMuon`, `traSach`, `giaHanMuon`, `huyPhieuMuon` | Hoàn thành D2-02..D2-05 (Mượn/Trả) |
| `src/controllers/khoanPhat.controller.js` | Quản lý Khoản phạt, Thu tiền, Miễn phạt & Hủy phạt | `layDanhSachCaNhan`, `layDanhSach`, `layChiTiet`, `thanhToan`, `mienPhat`, `huyPhat` | Hoàn thành D2-04..D2-05 (Khoản phạt) |
| `src/controllers/heThong.controller.js` | Cấu hình thư viện, Nhật ký hệ thống & Thống kê Dashboard | `layCauHinh`, `capNhatCauHinh`, `layDanhSachNhatKy`, `layChiTietNhatKy`, `layThongKeDashboard` | Hoàn thành Cấu hình, Nhật ký & Dashboard |

### 3.7. Services (`services/`)

| Đường dẫn file | Logic nghiệp vụ đảm nhiệm | Các hàm nghiệp vụ chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/services/auth.service.js` | Đăng ký độc giả (Transaction), đăng nhập (kiểm tra khóa tài khoản BR-03, phân biệt hạn chế mượn BR-04), đổi mật khẩu, lấy hồ sơ hiện tại | `dangKyDocGia(duLieu)`, `dangNhap({ tenDangNhap, matKhau })`, `doiMatKhau(taiKhoanId, { matKhauHienTai, matKhauMoi })`, `layThongTinHienTai(taiKhoanId)` | Hoàn thành D1-05 |
| `src/services/nhaXuatBan.service.js` | CRUD Nhà xuất bản, tự sinh `maNXB`, kiểm tra trùng `tenNXB` không phân biệt hoa/thường, thống kê `soDauSach`, đồng bộ `maNXB` sang `sach`, chặn xóa vật lý khi có sách tham chiếu (BR-11) | `layDanhSachNXB(query)`, `layChiTietNXB(id)`, `taoNXB(duLieu, nguoiThucHienId)`, `capNhatNXB(id, duLieuCapNhat, nguoiThucHienId)`, `capNhatTrangThaiNXB(id, trangThai, nguoiThucHienId)`, `xoaNXB(id)` | Hoàn thành D1-06 (NXB) |
| `src/services/sach.service.js` | CRUD Đầu sách, tự sinh `maSach`, kiểm tra NXB hoạt động, chống trùng đầu sách, điều chỉnh tồn kho thỏa bất biến `soQuyenKhaDung = tongSoQuyen - soQuyenDangMuon - soQuyenHuHong` kèm ghi `nhat_ky_he_thong` (BR-12), chặn xóa vật lý khi đã phát sinh giao dịch mượn (BR-11) | `layDanhSachSach(query)`, `layChiTietSach(id)`, `taoSach(duLieu, nguoiThucHienId)`, `capNhatSach(id, duLieuCapNhat, nguoiThucHienId)`, `dieuChinhTonKho(id, duLieuDieuChinh, user)`, `capNhatTrangThaiLuuThong(id, trangThaiLuuThong, nguoiThucHienId)`, `xoaSach(id)` | Hoàn thành D1-06 (Sách) |
| `src/services/docGia.service.js` | CRUD Độc giả (Transaction tạo/xóa `tai_khoan` + `doc_gia`), hồ sơ cá nhân Độc giả (BR-02), hạn chế/mở quyền mượn (BR-04, BR-12), khóa/mở tài khoản (BR-03, BR-12), ngừng hoạt động hồ sơ và chặn xóa vật lý khi có giao dịch (BR-11) | `layDanhSachDocGia(query)`, `layChiTietDocGia(id)`, `layHoSoCaNhanDocGia(taiKhoanId)`, `taoDocGia(duLieu, nguoiThucHienId)`, `capNhatDocGia(docGiaId, duLieuCapNhat, nguoiThucHienId)`, `capNhatHoSoCaNhanDocGia(taiKhoanId, duLieuCapNhat)`, `capNhatQuyenMuonDocGia(id, payload, user)`, `capNhatTrangThaiTaiKhoanDocGia(id, payload, user)`, `capNhatTrangThaiHoSoDocGia(id, payload, user)`, `xoaDocGia(id)` | Hoàn thành D1-06 (Độc giả) |
| `src/services/nhanVien.service.js` | CRUD Nhân viên dành cho `QUAN_TRI` (Transaction tạo/xóa `tai_khoan` + `nhan_vien`), chống tự khóa/tự xóa/tự hạ quyền Admin, chuyển `NGHI_VIEC` tự động khóa tài khoản + ghi `nhat_ky_he_thong` (BR-12), chặn xóa vật lý khi đã xử lý giao dịch (BR-11) | `layDanhSachNhanVien(query)`, `layChiTietNhanVien(id)`, `layHoSoCaNhanNhanVien(taiKhoanId)`, `taoNhanVien(duLieu, nguoiThucHienId)`, `capNhatNhanVien(id, duLieuCapNhat, user)`, `capNhatTrangThaiLamViecNhanVien(id, payload, user)`, `capNhatTrangThaiTaiKhoanNhanVien(id, payload, user)`, `xoaNhanVien(id, user)` | Hoàn thành D1-06 (Nhân viên) |
| `src/services/phieuMuon.service.js` | Lập phiếu mượn nhiều sách nguyên tử (Transaction, BR-01, BR-05, BR-06, BR-07, BR-14), trả sách toàn phần/từng phần (BR-08), đồng bộ quá hạn (BR-09), xử lý hư hỏng/mất sách & tự động tạo khoản phạt (BR-10), gia hạn mượn, hủy phiếu lập nhầm, ghi `nhat_ky_he_thong` (BR-12) | `layDanhSachPhieuMuon(query)`, `layLichSuMuonCuaDocGia(user, query)`, `layDanhSachSachQuaHan(query)`, `layChiTietPhieuMuon(id, user)`, `lapPhieuMuon(duLieu, user)`, `traSach(phieuMuonId, duLieuTra, user)`, `giaHanMuon(phieuMuonId, duLieuGiaHan, user)`, `huyPhieuMuon(phieuMuonId, payload, user)` | Hoàn thành D2-02..D2-05 (Mượn/Trả) |
| `src/services/khoanPhat.service.js` | Xem khoản phạt cá nhân (BR-02) & toàn hệ thống, thu tiền phạt toàn bộ/một phần (Transaction), miễn phạt (`DUOC_MIEN`), hủy phạt ghi sai (`DA_HUY` - BR-11), tự động giảm `tongTienPhatChuaTra`, mở lại quyền mượn `DUOC_MUON` khi hết nợ, đồng bộ `chiTietMuon.trangThai = DA_XU_LY`, ghi `nhat_ky_he_thong` (BR-12) | `layDanhSachKhoanPhat(query)`, `layDanhSachKhoanPhatCaNhan(user, query)`, `layChiTietKhoanPhat(id, user)`, `thanhToanKhoanPhat(id, payload, user)`, `mienKhoanPhat(id, payload, user)`, `huyKhoanPhat(id, payload, user)` | Hoàn thành D2-04..D2-05 (Khoản phạt) |
| `src/services/heThong.service.js` | Quản lý cấu hình thư viện `MAC_DINH` (`QUAN_TRI` cập nhật + ghi `nhat_ky_he_thong` `CAP_NHAT_CAU_HINH`), tra cứu & lọc `nhat_ky_he_thong` bất biến, tổng hợp thống kê Dashboard (Task D3-02) | `layCauHinhThuVien()`, `capNhatCauHinhThuVien(payload, user)`, `layDanhSachNhatKyHeThong(query)`, `layChiTietNhatKyHeThong(id)`, `layThongKeDashboard()` | Hoàn thành Cấu hình, Nhật ký & Dashboard |

### 3.8. Validators, Utils & Tests (`validators/`, `utils/`, `tests/`)

| Đường dẫn file | Chức năng chính | Các hàm chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/validators/auth.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Auth | `validateDangKyDocGia(body)`, `validateDangNhap(body)`, `validateDoiMatKhau(body)` | Hoàn thành D1-05 |
| `src/validators/nhaXuatBan.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Nhà xuất bản | `validateTaoNXB(body)`, `validateCapNhatNXB(body)`, `validateCapNhatTrangThaiNXB(body)` | Hoàn thành D1-06 (NXB) |
| `src/validators/sach.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Sách & Tồn kho | `validateTaoSach(body)`, `validateCapNhatSach(body)`, `validateDieuChinhTonKho(body)`, `validateCapNhatTrangThaiSach(body)` | Hoàn thành D1-06 (Sách) |
| `src/validators/docGia.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Độc giả | `validateTaoDocGia(body)`, `validateCapNhatDocGia(body, choPhepSuaMaDocGia)`, `validateCapNhatQuyenMuon(body)`, `validateCapNhatTrangThaiTaiKhoan(body)`, `validateCapNhatTrangThaiHoSo(body)` | Hoàn thành D1-06 (Độc giả) |
| `src/validators/nhanVien.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Nhân viên | `validateTaoNhanVien(body)`, `validateCapNhatNhanVien(body)`, `validateCapNhatTrangThaiLamViec(body)`, `validateCapNhatTrangThaiTaiKhoanNV(body)` | Hoàn thành D1-06 (Nhân viên) |
| `src/validators/phieuMuon.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Mượn – Trả Sách | `validateLapPhieuMuon(body)`, `validateTraSach(body)`, `validateGiaHanMuon(body)`, `validateHuyPhieuMuon(body)` | Hoàn thành D2-02..D2-05 (Mượn/Trả) |
| `src/validators/khoanPhat.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào cho module Khoản phạt | `validateThanhToanPhat(body)`, `validateMienHoacHuyPhat(body, tenThaoTac)` | Hoàn thành D2-04..D2-05 (Khoản phạt) |
| `src/validators/heThong.validator.js` | Kiểm tra hợp lệ dữ liệu đầu vào khi cập nhật cấu hình thư viện | `validateCapNhatCauHinh(body)` | Hoàn thành Cấu hình |
| `src/utils/AppError.js` | Lớp lỗi nghiệp vụ tùy chỉnh chứa `statusCode`, `errorCode`, `details` | `class AppError` | Hoàn thành D1-05 |
| `src/utils/seed.js` | Script khởi tạo dữ liệu mẫu idempotent (Cấu hình mặc định, Admin, Thủ thư, 2 Độc giả, 3 NXB, 5 Đầu sách) | `seedDatabase()`, chạy bằng `npm run seed` | Hoàn thành D1-02 |

---

## 4. Chú thích chi tiết: `frontend/`

### 4.1. Cấu hình lõi (`api/`, `router/`, `stores/`, `utils/`, `assets/`)

| Đường dẫn file | Chức năng chính | Các hàm / state / route quan trọng | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/assets/theme.css` | Design System toàn cục theo `UI_DESIGN.md` (biến màu `#3C8DBC`, `#222D32`, button states, table admin) | CSS variables, `.admin-card`, `.table-admin`, `.btn-icon-sm` | Hoàn thành Chặng 1 |
| `src/api/axios.js` | Axios instance, tự động gắn JWT Bearer token, xử lý lỗi `401` / `403 TAI_KHOAN_BI_KHOA` | `apiClient`, `TOKEN_KEY`, interceptors | Hoàn thành Chặng 1 |
| `src/api/auth.api.js` | Gọi nhóm endpoint `/api/auth/*` | `login()`, `register()`, `getMe()`, `changePassword()`, `logout()` | Hoàn thành Chặng 1 |
| `src/api/book.api.js` | Gọi nhóm endpoint `/api/books/*` | `getList()`, `getById()`, `create()`, `update()`, `adjustInventory()`, `updateStatus()`, `remove()` | Hoàn thành Chặng 2A |
| `src/api/publisher.api.js` | Gọi nhóm endpoint `/api/publishers/*` | `getList()`, `getById()`, `create()`, `update()`, `updateStatus()`, `remove()` | Hoàn thành Chặng 2A |
| `src/api/reader.api.js` | Gọi nhóm endpoint `/api/readers/*` | `getMe()`, `updateMe()`, `getList()`, `create()`, `update()`, `update*Status()`, `remove()` | Hoàn thành Chặng 2A |
| `src/api/employee.api.js` | Gọi nhóm endpoint `/api/employees/*` | `getMe()`, `getList()`, `create()`, `update()`, `updateWorkStatus()`, `updateAccountStatus()`, `remove()` | Hoàn thành Chặng 2C |
| `src/api/loan.api.js` | Gọi nhóm endpoint `/api/loans/*` | `getMyHistory()`, `getOverdueItems()`, `getList()`, `getById()`, `create()`, `returnBooks()`, `extendBook()`, `cancel()` | Hoàn thành Chặng 3 (1/5) |
| `src/api/system.api.js` | Gọi `/api/settings`, `/api/audit-logs`, `/api/dashboard` | `getSettings()`, `updateSettings()`, `getAuditLogs()`, `getAuditLogById()`, `getDashboardSummary()` | Hoàn thành Chặng 3 (2/5) |
| `src/api/fine.api.js` | Gọi nhóm endpoint `/api/fines/*` | `getMyFines()`, `getList()`, `getById()`, `pay()`, `waive()`, `cancel()` | Hoàn thành Chặng 3 (4/5) |
| `src/router/index.js` | Định tuyến 4 nhóm giao diện & Navigation Guards phân quyền 3 vai trò (`QUAN_TRI`, `THU_THU`, `DOC_GIA`) | `routes`, `router.beforeEach()` | Hoàn thành Chặng 1 |
| `src/stores/auth.store.js` | Quản lý phiên đăng nhập, hồ sơ & getters phân quyền | `token`, `taiKhoan`, `hoSo`, `isAdmin`, `isStaff`, `isReader`, `isReaderRestricted`, `login()`, `register()`, `logout()` | Hoàn thành Chặng 1 |
| `src/stores/toast.store.js` | Quản lý hàng đợi thông báo Toast toàn cục | `items`, `success()`, `error()`, `warning()`, `info()`, `remove()` | Hoàn thành Chặng 1 |
| `src/utils/constants.js` | Bản đồ ánh xạ toàn bộ Enum Backend → nhãn tiếng Việt có dấu & màu Badge | `ENUM_MAPS`, `VAI_TRO_MAP`, `TRANG_THAI_*_MAP`, `PHAI_OPTIONS` | Hoàn thành Chặng 1 |
| `src/utils/format.js` | Format ngày tháng, tiền tệ VNĐ & chữ viết tắt Avatar | `formatDate()`, `formatDateTime()`, `formatCurrency()`, `getInitials()` | Hoàn thành Chặng 1 |

### 4.2. Layouts & Components (`layouts/`, `components/`)

| Đường dẫn file | Chức năng giao diện | Props / Emits chính | Ghi chú |
| :--- | :--- | :--- | :--- |
| `src/layouts/AuthLayout.vue` | Khung căn giữa cho Đăng nhập / Đăng ký | `<RouterView />` | Hoàn thành Chặng 1 |
| `src/layouts/ReaderLayout.vue` | Khung Cổng Độc giả & Khách (Navbar active + Banner cảnh báo `BI_HAN_CHE` theo BR-04) | `<RouterView />` | Hoàn thành Chặng 1 |
| `src/layouts/RoleBasedLayout.vue` | Layout chọn động `StaffLayout` (nếu `QUAN_TRI`/`THU_THU`) hoặc `ReaderLayout` (nếu `DOC_GIA`) cho `/change-password` | Tự động đọc `authStore.isStaff` | Đã bổ sung khi review |
| `src/layouts/StaffLayout.vue` | Khung Quản trị Thủ thư & Admin (Sidebar tối Accordion active + Header `#3C8DBC` + Breadcrumb) | `<RouterView />`, ẩn menu `QUẢN TRỊ HỆ THỐNG` với `THU_THU` | Hoàn thành Chặng 1 |
| `src/components/StatusBadge.vue` | Hiển thị Badge tiếng Việt theo Enum | Props: `type`, `value` | Hoàn thành Chặng 1 |
| `src/components/PaginationBar.vue` | Thanh phân trang dùng chung cho mọi bảng | Props: `page`, `limit`, `totalItems`, `totalPages`; Emit: `change-page` | Hoàn thành Chặng 1 |
| `src/components/ConfirmModal.vue` | Modal xác nhận thao tác (hỗ trợ ô nhập `lyDo` bắt buộc theo BR-12) | Props: `show`, `title`, `message`, `requireReason`, `loading`; Emits: `confirm`, `cancel` | Hoàn thành Chặng 1 |
| `src/components/AlertToast.vue` | Hiển thị danh sách thông báo góc trên bên phải | Kết nối `useToastStore()` | Hoàn thành Chặng 1 |
| `src/components/InputSearch.vue` | Ô tìm kiếm chuẩn có nút Tìm kiếm & Enter | Props: `modelValue`, `placeholder`, `loading`; Emits: `update:modelValue`, `submit` | Hoàn thành Chặng 1 |

### 4.3. Views theo vai trò (`views/`)

| Nhóm thư mục | Đường dẫn file | Mô tả màn hình & chức năng | API sử dụng |
| :--- | :--- | :--- | :--- |
| `views/auth/` | `LoginView.vue` | Đăng nhập (cả 3 vai trò), ẩn/hiện mật khẩu, xử lý khóa tài khoản (BR-03) | `POST /api/auth/login` |
| `views/auth/` | `RegisterView.vue` | Đăng ký tài khoản + hồ sơ độc giả mới | `POST /api/auth/register` |
| `views/auth/` | `ChangePasswordView.vue` | Đổi mật khẩu (dùng chung 3 vai trò) | `PUT /api/auth/change-password` |
| `views/reader/` | `BookCatalogView.vue` | Tra cứu sách công khai & Độc giả (Lưới/Bảng, bộ lọc, Modal chi tiết sách) | `GET /api/books`, `GET /api/books/:id`, `GET /api/publishers` |
| `views/reader/` | `MyProfileView.vue` | Xem & cập nhật hồ sơ cá nhân Độc giả | `GET /api/readers/me`, `PUT /api/readers/me` |
| `views/reader/` | `MyLoansView.vue` | Lịch sử & chi tiết phiếu mượn cá nhân của Độc giả | `GET /api/loans/my-history` |
| `views/reader/` | `MyFinesView.vue` | Khoản phạt cá nhân & tổng nợ phạt của Độc giả | `GET /api/fines/my-fines` |
| `views/librarian/` | `PublisherListView.vue` | Quản lý Nhà xuất bản (CRUD, đổi trạng thái, chặn xóa khi có sách tham chiếu BR-11) | `GET/POST/PUT/PATCH/DELETE /api/publishers` |
| `views/librarian/` | `BookListView.vue` | Quản lý Đầu sách & Tồn kho (tách riêng Modal Sửa thông tin & Điều chỉnh tồn kho BR-12) | `GET/POST/PUT/PATCH/DELETE /api/books` |
| `views/librarian/` | `ReaderListView.vue` | Quản lý Độc giả (tạo/sửa + 3 nút trạng thái: quyền mượn BR-04, khóa TK BR-03, hồ sơ BR-11) | `GET/POST/PUT/PATCH/DELETE /api/readers` |
| `views/librarian/` | `LoanListView.vue` | Danh sách phiếu mượn & Tab sách đang quá hạn | `GET /api/loans`, `GET /api/loans/overdue-items` |
| `views/librarian/` | `LoanCreateView.vue` | Lập phiếu mượn nhiều đầu sách (kiểm tra quyền mượn, nợ phạt, hạn mức sách) | `POST /api/loans`, `GET /api/readers`, `GET /api/books`, `GET /api/settings` |
| `views/librarian/` | `LoanDetailView.vue` | Chi tiết phiếu mượn, trả sách từng phần (BR-08), gia hạn và hủy phiếu | `GET /api/loans/:id`, `POST /return`, `POST /extend`, `PATCH /cancel` |
| `views/librarian/` | `FineListView.vue` | Quản lý khoản phạt (thu tiền toàn phần/một phần, miễn phạt, hủy phạt BR-12) | `GET /api/fines`, `POST /pay`, `PATCH /waive`, `PATCH /cancel` |
| `views/librarian/` | `DashboardView.vue` | Dashboard thống kê tổng quan thư viện (4 KPI cards + hoạt động gần đây) | `GET /api/dashboard/summary` |
| `views/admin/` | `EmployeeListView.vue` | Quản lý Nhân viên dành riêng cho `QUAN_TRI` (chống tự khóa/tự xóa/tự hạ quyền) | `GET/POST/PUT/PATCH/DELETE /api/employees` |
| `views/admin/` | `SettingsView.vue` | Cấu hình chính sách thư viện động dành riêng cho `QUAN_TRI` (bắt buộc `lyDo` BR-12) | `GET /api/settings`, `PUT /api/settings` |
| `views/admin/` | `AuditLogListView.vue` | Tra cứu Nhật ký hệ thống bất biến & Modal so sánh Diff `duLieuTruoc`/`duLieuSau` | `GET /api/audit-logs`, `GET /api/audit-logs/:id` |
| `views/errors/` | `ForbiddenView.vue`, `NotFoundView.vue` | Trang lỗi 403 không đủ quyền & 404 không tìm thấy | — |
| `views/` | `PlaceholderView.vue` | Trang giữ chỗ cho các route Chặng 2–4 để kiểm thử Sidebar/Navbar active | — |
