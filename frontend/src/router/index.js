import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

import AuthLayout from '@/layouts/AuthLayout.vue'
import ReaderLayout from '@/layouts/ReaderLayout.vue'
import RoleBasedLayout from '@/layouts/RoleBasedLayout.vue'
import StaffLayout from '@/layouts/StaffLayout.vue'

const routes = [
  {
    path: '/',
    redirect: '/books',
  },

  // 1. Nhóm màn hình Xác thực (Guest)
  {
    path: '/',
    component: AuthLayout,
    meta: { guestOnly: true },
    children: [
      {
        path: 'login',
        name: 'login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: { title: 'Đăng nhập' },
      },
      {
        path: 'register',
        name: 'register',
        component: () => import('@/views/auth/RegisterView.vue'),
        meta: { title: 'Đăng ký độc giả' },
      },
    ],
  },

  // 2. Nhóm màn hình Công khai (Khách) & Độc giả (DOC_GIA)
  {
    path: '/',
    component: ReaderLayout,
    children: [
      {
        path: 'books',
        name: 'public.books',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: { title: 'Tra cứu sách thư viện', stage: 'Chặng 2 — Tra cứu sách công khai' },
      },
      {
        path: 'reader/books',
        name: 'reader.books',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['DOC_GIA'],
          title: 'Tra cứu sách',
          stage: 'Chặng 2 — Cổng Độc giả',
        },
      },
      {
        path: 'reader/loans',
        name: 'reader.loans',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['DOC_GIA'],
          title: 'Phiếu mượn của tôi',
          stage: 'Chặng 3 — Lịch sử mượn trả Độc giả',
        },
      },
      {
        path: 'reader/fines',
        name: 'reader.fines',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['DOC_GIA'],
          title: 'Khoản phạt của tôi',
          stage: 'Chặng 3 — Khoản phạt Độc giả',
        },
      },
      {
        path: 'reader/profile',
        name: 'reader.profile',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['DOC_GIA'],
          title: 'Hồ sơ cá nhân',
          stage: 'Chặng 2 — Hồ sơ cá nhân Độc giả',
        },
      },
    ],
  },

  // 2.5. Đổi mật khẩu dùng chung 3 vai trò (tự động chọn StaffLayout / ReaderLayout)
  {
    path: '/',
    component: RoleBasedLayout,
    children: [
      {
        path: 'change-password',
        name: 'change-password',
        component: () => import('@/views/auth/ChangePasswordView.vue'),
        meta: {
          requiresAuth: true,
          roles: ['QUAN_TRI', 'THU_THU', 'DOC_GIA'],
          title: 'Đổi mật khẩu',
          breadcrumbs: ['Tài khoản', 'Đổi mật khẩu'],
        },
      },
    ],
  },

  // 3. Nhóm màn hình Nhân viên / Thủ thư (THU_THU & QUAN_TRI)
  {
    path: '/staff',
    component: StaffLayout,
    meta: { requiresAuth: true, roles: ['QUAN_TRI', 'THU_THU'] },
    children: [
      {
        path: 'dashboard',
        name: 'staff.dashboard',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Tổng quan thư viện',
          breadcrumbs: ['Tổng quan'],
          stage: 'Chặng 4 — Dashboard thống kê',
        },
      },
      {
        path: 'publishers',
        name: 'staff.publishers',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Nhà xuất bản',
          breadcrumbs: ['Quản lý danh mục', 'Nhà xuất bản'],
          stage: 'Chặng 2 — Quản lý Nhà xuất bản',
        },
      },
      {
        path: 'books',
        name: 'staff.books',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Đầu sách & Tồn kho',
          breadcrumbs: ['Quản lý danh mục', 'Đầu sách & Tồn kho'],
          stage: 'Chặng 2 — Quản lý Đầu sách & Tồn kho',
        },
      },
      {
        path: 'readers',
        name: 'staff.readers',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Độc giả',
          breadcrumbs: ['Quản lý Độc giả'],
          stage: 'Chặng 2 — Quản lý Độc giả',
        },
      },
      {
        path: 'loans',
        name: 'staff.loans',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Phiếu mượn & Quá hạn',
          breadcrumbs: ['Nghiệp vụ mượn – trả', 'Danh sách phiếu mượn'],
          stage: 'Chặng 3 — Quản lý Phiếu mượn',
        },
      },
      {
        path: 'loans/create',
        name: 'staff.loans.create',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Lập phiếu mượn mới',
          breadcrumbs: ['Nghiệp vụ mượn – trả', 'Lập phiếu mượn mới'],
          stage: 'Chặng 3 — Lập phiếu mượn',
        },
      },
      {
        path: 'loans/:id',
        name: 'staff.loans.detail',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Chi tiết phiếu mượn',
          breadcrumbs: ['Nghiệp vụ mượn – trả', 'Chi tiết phiếu mượn'],
          stage: 'Chặng 3 — Chi tiết & Trả sách từng phần',
        },
      },
      {
        path: 'fines',
        name: 'staff.fines',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Khoản phạt',
          breadcrumbs: ['Nghiệp vụ mượn – trả', 'Quản lý khoản phạt'],
          stage: 'Chặng 3 — Quản lý Khoản phạt',
        },
      },
      {
        path: 'audit-logs',
        name: 'staff.audit-logs',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Nhật ký hệ thống',
          breadcrumbs: ['Nhật ký hệ thống'],
          stage: 'Chặng 4 — Nhật ký hệ thống',
        },
      },
    ],
  },

  // 4. Nhóm màn hình Quản trị viên (Chỉ QUAN_TRI)
  {
    path: '/admin',
    component: StaffLayout,
    meta: { requiresAuth: true, roles: ['QUAN_TRI'] },
    children: [
      {
        path: 'employees',
        name: 'admin.employees',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Quản lý Nhân viên',
          breadcrumbs: ['Quản trị hệ thống', 'Quản lý Nhân viên'],
          stage: 'Chặng 2 — Quản lý Nhân viên (Admin)',
        },
      },
      {
        path: 'settings',
        name: 'admin.settings',
        component: () => import('@/views/PlaceholderView.vue'),
        meta: {
          title: 'Cấu hình Thư viện',
          breadcrumbs: ['Quản trị hệ thống', 'Cấu hình Thư viện'],
          stage: 'Chặng 4 — Cấu hình Thư viện (Admin)',
        },
      },
    ],
  },

  // 5. Trang lỗi 403 / 404
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('@/views/errors/ForbiddenView.vue'),
    meta: { title: '403 — Không đủ quyền truy cập' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'notfound',
    component: () => import('@/views/errors/NotFoundView.vue'),
    meta: { title: '404 — Không tìm thấy trang' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.isInitialized) {
    await authStore.initAuth()
  }

  // Cập nhật tiêu đề tab trình duyệt
  if (to.meta?.title) {
    document.title = `${to.meta.title} — Thư viện`
  }

  // Nếu đã đăng nhập mà vào /login hoặc /register → về trang chủ theo vai trò
  if (to.meta?.guestOnly && authStore.isAuthenticated) {
    return authStore.defaultHomeRoute
  }

  // Kiểm tra route yêu cầu đăng nhập
  if (to.meta?.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  // Kiểm tra phân quyền vai trò
  if (Array.isArray(to.meta?.roles) && to.meta.roles.length > 0) {
    if (!to.meta.roles.includes(authStore.vaiTro)) {
      return { name: 'forbidden' }
    }
  }

  return true
})

export default router
