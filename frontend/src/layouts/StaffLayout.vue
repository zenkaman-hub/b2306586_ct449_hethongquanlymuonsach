<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import StatusBadge from '@/components/StatusBadge.vue'
import { getInitials } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const isSidebarCollapsed = ref(false)
const isMobileSidebarOpen = ref(false)
const showUserDropdown = ref(false)
const userMenuRef = ref(null)

const openGroups = reactive({
  catalog: true,
  circulation: true,
  admin: true,
})

const initials = computed(() => getInitials(authStore.displayName))
const pageTitle = computed(() => route.meta?.title || 'Quản trị thư viện')
const breadcrumbs = computed(() => route.meta?.breadcrumbs || [])

function isRouteActive(pathPrefix) {
  return route.path === pathPrefix || route.path.startsWith(`${pathPrefix}/`)
}

// Tự động mở nhóm Accordion tương ứng khi điều hướng trực tiếp vào route con
watch(
  () => route.path,
  (path) => {
    if (path.startsWith('/staff/publishers') || path.startsWith('/staff/books')) {
      openGroups.catalog = true
    }
    if (path.startsWith('/staff/loans') || path.startsWith('/staff/fines')) {
      openGroups.circulation = true
    }
    if (path.startsWith('/admin/')) {
      openGroups.admin = true
    }
    isMobileSidebarOpen.value = false
  },
  { immediate: true }
)

function toggleSidebar() {
  if (window.innerWidth < 768) {
    isMobileSidebarOpen.value = !isMobileSidebarOpen.value
  } else {
    isSidebarCollapsed.value = !isSidebarCollapsed.value
  }
}

function toggleGroup(groupKey) {
  if (isSidebarCollapsed.value) {
    isSidebarCollapsed.value = false
    openGroups[groupKey] = true
    return
  }
  openGroups[groupKey] = !openGroups[groupKey]
}

function handleDocumentClick(event) {
  if (showUserDropdown.value && userMenuRef.value && !userMenuRef.value.contains(event.target)) {
    showUserDropdown.value = false
  }
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape') {
    showUserDropdown.value = false
    isMobileSidebarOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
  document.addEventListener('keydown', handleDocumentKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick)
  document.removeEventListener('keydown', handleDocumentKeydown)
})

async function handleLogout() {
  showUserDropdown.value = false
  await authStore.logout()
  toastStore.info('Bạn đã đăng xuất khỏi khu vực quản trị.')
  router.push('/login')
}
</script>

<template>
  <div
    class="staff-shell"
    :class="{ 'sidebar-collapsed': isSidebarCollapsed, 'mobile-open': isMobileSidebarOpen }"
  >
    <!-- Top Header Bar (mẫu Web Admin #3C8DBC) -->
    <header class="staff-header">
      <RouterLink to="/staff/dashboard" class="staff-logo text-decoration-none">
        <i class="fas fa-book-atlas logo-icon"></i>
        <span class="logo-text">THƯ VIỆN ADMIN</span>
      </RouterLink>

      <div class="staff-topbar d-flex align-items-center justify-content-between flex-grow-1 px-3">
        <div class="d-flex align-items-center gap-2">
          <button
            type="button"
            class="topbar-btn"
            title="Thu gọn / Mở rộng menu"
            @click="toggleSidebar"
          >
            <i class="fas fa-bars"></i>
          </button>

          <RouterLink
            to="/books"
            class="topbar-link d-none d-sm-inline-flex align-items-center gap-1"
            title="Xem giao diện tra cứu phía độc giả"
          >
            <i class="fas fa-arrow-up-right-from-square"></i>
            <span>Xem cổng độc giả</span>
          </RouterLink>
        </div>

        <div ref="userMenuRef" class="position-relative">
          <button
            type="button"
            class="topbar-user-btn"
            @click="showUserDropdown = !showUserDropdown"
          >
            <span class="topbar-avatar">{{ initials }}</span>
            <span class="d-none d-md-inline fw-medium">{{ authStore.displayName }}</span>
            <StatusBadge
              type="vaiTro"
              :value="authStore.vaiTro"
              class="d-none d-lg-inline-block"
            />
            <i class="fas fa-chevron-down small"></i>
          </button>

          <div v-if="showUserDropdown" class="staff-user-dropdown modal-animate">
            <div class="px-3 py-2 border-bottom bg-light">
              <div class="fw-semibold">{{ authStore.displayName }}</div>
              <div class="small text-muted">
                {{ authStore.hoSo?.msnv || authStore.taiKhoan?.tenDangNhap }}
              </div>
            </div>
            <RouterLink
              to="/change-password"
              class="staff-dropdown-item"
              @click="showUserDropdown = false"
            >
              <i class="fas fa-key me-2"></i>Đổi mật khẩu
            </RouterLink>
            <button
              type="button"
              class="staff-dropdown-item text-danger w-100 text-start border-0 bg-transparent"
              @click="handleLogout"
            >
              <i class="fas fa-right-from-bracket me-2"></i>Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </header>

    <!-- Mobile Backdrop -->
    <div
      v-if="isMobileSidebarOpen"
      class="mobile-backdrop d-md-none"
      @click="isMobileSidebarOpen = false"
    ></div>

    <!-- Left Sidebar (#222D32) -->
    <aside class="staff-sidebar">
      <!-- User Panel -->
      <div class="sidebar-user-panel">
        <div class="sidebar-avatar">{{ initials }}</div>
        <div class="sidebar-user-info">
          <div class="user-name text-truncate">{{ authStore.displayName }}</div>
          <div class="user-status">
            <span class="status-dot"></span> Online
          </div>
        </div>
      </div>

      <div class="sidebar-section-label">MAIN NAVIGATION</div>

      <nav class="sidebar-menu">
        <!-- Dashboard -->
        <RouterLink
          to="/staff/dashboard"
          class="sidebar-item"
          title="Tổng quan"
          :class="{ 'is-active': route.path === '/staff/dashboard' }"
        >
          <i class="fas fa-gauge-high item-icon"></i>
          <span class="item-label">Tổng quan</span>
        </RouterLink>

        <!-- Group: QUẢN LÝ DANH MỤC -->
        <div class="sidebar-group" :class="{ 'is-open': openGroups.catalog }">
          <button
            type="button"
            class="sidebar-item sidebar-group-toggle"
            title="Quản lý danh mục"
            :class="{
              'is-active': isRouteActive('/staff/publishers') || isRouteActive('/staff/books'),
            }"
            @click="toggleGroup('catalog')"
          >
            <i class="fas fa-layer-group item-icon"></i>
            <span class="item-label">QUẢN LÝ DANH MỤC</span>
            <i class="fas fa-angle-left group-arrow"></i>
          </button>
          <div v-show="openGroups.catalog && !isSidebarCollapsed" class="sidebar-submenu">
            <RouterLink
              to="/staff/publishers"
              class="sidebar-subitem"
              :class="{ 'is-active': isRouteActive('/staff/publishers') }"
            >
              <i
                class="sub-icon"
                :class="
                  isRouteActive('/staff/publishers') ? 'fas fa-circle-dot' : 'far fa-circle'
                "
              ></i>
              <span>Nhà xuất bản</span>
            </RouterLink>
            <RouterLink
              to="/staff/books"
              class="sidebar-subitem"
              :class="{ 'is-active': isRouteActive('/staff/books') }"
            >
              <i
                class="sub-icon"
                :class="isRouteActive('/staff/books') ? 'fas fa-circle-dot' : 'far fa-circle'"
              ></i>
              <span>Đầu sách & Tồn kho</span>
            </RouterLink>
          </div>
        </div>

        <!-- Group: NGHIỆP VỤ MƯỢN – TRẢ -->
        <div class="sidebar-group" :class="{ 'is-open': openGroups.circulation }">
          <button
            type="button"
            class="sidebar-item sidebar-group-toggle"
            title="Nghiệp vụ mượn – trả"
            :class="{
              'is-active': isRouteActive('/staff/loans') || isRouteActive('/staff/fines'),
            }"
            @click="toggleGroup('circulation')"
          >
            <i class="fas fa-book-open-reader item-icon"></i>
            <span class="item-label">NGHIỆP VỤ MƯỢN – TRẢ</span>
            <i class="fas fa-angle-left group-arrow"></i>
          </button>
          <div v-show="openGroups.circulation && !isSidebarCollapsed" class="sidebar-submenu">
            <RouterLink
              to="/staff/loans"
              class="sidebar-subitem"
              :class="{ 'is-active': route.path === '/staff/loans' }"
            >
              <i
                class="sub-icon"
                :class="route.path === '/staff/loans' ? 'fas fa-circle-dot' : 'far fa-circle'"
              ></i>
              <span>Danh sách phiếu mượn</span>
            </RouterLink>
            <RouterLink
              to="/staff/loans/create"
              class="sidebar-subitem"
              :class="{ 'is-active': route.path === '/staff/loans/create' }"
            >
              <i
                class="sub-icon"
                :class="
                  route.path === '/staff/loans/create' ? 'fas fa-circle-dot' : 'far fa-circle'
                "
              ></i>
              <span>Lập phiếu mượn mới</span>
            </RouterLink>
            <RouterLink
              to="/staff/fines"
              class="sidebar-subitem"
              :class="{ 'is-active': isRouteActive('/staff/fines') }"
            >
              <i
                class="sub-icon"
                :class="isRouteActive('/staff/fines') ? 'fas fa-circle-dot' : 'far fa-circle'"
              ></i>
              <span>Quản lý khoản phạt</span>
            </RouterLink>
          </div>
        </div>

        <!-- Quản lý Độc giả -->
        <RouterLink
          to="/staff/readers"
          class="sidebar-item"
          title="Quản lý Độc giả"
          :class="{ 'is-active': isRouteActive('/staff/readers') }"
        >
          <i class="fas fa-users item-icon"></i>
          <span class="item-label">QUẢN LÝ ĐỘC GIẢ</span>
        </RouterLink>

        <!-- Nhật ký hệ thống -->
        <RouterLink
          to="/staff/audit-logs"
          class="sidebar-item"
          title="Nhật ký hệ thống"
          :class="{ 'is-active': isRouteActive('/staff/audit-logs') }"
        >
          <i class="fas fa-clock-rotate-left item-icon"></i>
          <span class="item-label">NHẬT KÝ HỆ THỐNG</span>
        </RouterLink>

        <!-- Group riêng cho QUAN_TRI -->
        <div
          v-if="authStore.isAdmin"
          class="sidebar-group"
          :class="{ 'is-open': openGroups.admin }"
        >
          <button
            type="button"
            class="sidebar-item sidebar-group-toggle"
            title="Quản trị hệ thống"
            :class="{ 'is-active': route.path.startsWith('/admin/') }"
            @click="toggleGroup('admin')"
          >
            <i class="fas fa-user-shield item-icon"></i>
            <span class="item-label">QUẢN TRỊ HỆ THỐNG</span>
            <i class="fas fa-angle-left group-arrow"></i>
          </button>
          <div v-show="openGroups.admin && !isSidebarCollapsed" class="sidebar-submenu">
            <RouterLink
              to="/admin/employees"
              class="sidebar-subitem"
              :class="{ 'is-active': isRouteActive('/admin/employees') }"
            >
              <i
                class="sub-icon"
                :class="
                  isRouteActive('/admin/employees') ? 'fas fa-circle-dot' : 'far fa-circle'
                "
              ></i>
              <span>Quản lý Nhân viên</span>
            </RouterLink>
            <RouterLink
              to="/admin/settings"
              class="sidebar-subitem"
              :class="{ 'is-active': isRouteActive('/admin/settings') }"
            >
              <i
                class="sub-icon"
                :class="
                  isRouteActive('/admin/settings') ? 'fas fa-circle-dot' : 'far fa-circle'
                "
              ></i>
              <span>Cấu hình Thư viện</span>
            </RouterLink>
          </div>
        </div>
      </nav>
    </aside>

    <!-- Main Content Area -->
    <div class="staff-main">
      <!-- Page Header + Breadcrumb -->
      <div class="content-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <h1 class="page-title mb-0">{{ pageTitle }}</h1>
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb mb-0 small">
            <li class="breadcrumb-item">
              <RouterLink to="/staff/dashboard" class="text-decoration-none text-secondary">
                <i class="fas fa-house me-1"></i>Trang chủ
              </RouterLink>
            </li>
            <li
              v-for="(crumb, idx) in breadcrumbs"
              :key="idx"
              class="breadcrumb-item"
              :class="{ active: idx === breadcrumbs.length - 1 }"
            >
              {{ crumb }}
            </li>
          </ol>
        </nav>
      </div>

      <!-- Page Body -->
      <main class="content-body">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.staff-shell {
  min-height: 100vh;
  background-color: var(--bg-canvas);
}

/* Header */
.staff-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--header-height);
  background-color: var(--color-primary);
  display: flex;
  z-index: 1040;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

.staff-logo {
  width: var(--sidebar-width);
  background-color: var(--color-primary-dark);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.4px;
  flex-shrink: 0;
  transition: width 0.2s ease;
}

.sidebar-collapsed .staff-logo {
  width: var(--sidebar-collapsed-width);
}
.sidebar-collapsed .logo-text {
  display: none;
}

.topbar-btn {
  background: transparent;
  border: none;
  color: #ffffff;
  width: 36px;
  height: 36px;
  border-radius: 4px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.topbar-btn:hover {
  background-color: var(--color-primary-dark);
}

.topbar-link {
  color: rgba(255, 255, 255, 0.92);
  text-decoration: none;
  font-size: 13px;
  padding: 5px 10px;
  border-radius: 4px;
}
.topbar-link:hover {
  background-color: var(--color-primary-dark);
  color: #ffffff;
}

.topbar-user-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border: none;
  color: #ffffff;
  padding: 5px 10px;
  border-radius: 4px;
  cursor: pointer;
}
.topbar-user-btn:hover {
  background-color: var(--color-primary-dark);
}

.topbar-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #ffffff;
  color: var(--color-primary-darker);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.staff-user-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 210px;
  background: #ffffff;
  border: 1px solid var(--border-color);
  border-radius: 5px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  z-index: 1060;
}

.staff-dropdown-item {
  display: block;
  padding: 9px 14px;
  color: var(--text-main);
  text-decoration: none;
  font-size: 13.5px;
}
.staff-dropdown-item:hover {
  background-color: #f0f7fc;
  color: var(--color-primary);
}

/* Sidebar */
.staff-sidebar {
  position: fixed;
  top: var(--header-height);
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background-color: var(--sidebar-bg);
  color: var(--sidebar-text);
  overflow-y: auto;
  z-index: 1035;
  transition: width 0.2s ease, transform 0.2s ease;
}

.sidebar-collapsed .staff-sidebar {
  width: var(--sidebar-collapsed-width);
}

.sidebar-user-panel {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.sidebar-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background-color: var(--color-primary);
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sidebar-user-info {
  min-width: 0;
}
.user-name {
  color: #ffffff;
  font-weight: 600;
  font-size: 13.5px;
}
.user-status {
  font-size: 11.5px;
  color: #8aa4af;
  display: flex;
  align-items: center;
  gap: 5px;
}
.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-success);
  display: inline-block;
}

.sidebar-section-label {
  background-color: var(--sidebar-dark);
  color: #4b646f;
  font-size: 11px;
  font-weight: 600;
  padding: 9px 14px;
  letter-spacing: 0.6px;
}

.sidebar-collapsed .sidebar-user-info,
.sidebar-collapsed .sidebar-section-label,
.sidebar-collapsed .item-label,
.sidebar-collapsed .group-arrow {
  display: none;
}

.sidebar-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  color: var(--sidebar-text);
  text-decoration: none;
  background: transparent;
  border: none;
  border-left: 3px solid transparent;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  text-align: left;
  transition: all 0.16s ease;
}

.sidebar-item:hover {
  background-color: var(--sidebar-active-bg);
  color: #ffffff;
}

.sidebar-item.is-active {
  background-color: var(--sidebar-active-bg);
  color: #ffffff;
  border-left-color: var(--color-primary);
  font-weight: 600;
}

.item-icon {
  width: 18px;
  text-align: center;
  font-size: 14px;
  flex-shrink: 0;
}

.item-label {
  flex: 1;
}

.group-arrow {
  transition: transform 0.2s ease;
  font-size: 12px;
}

.sidebar-group.is-open .group-arrow {
  transform: rotate(-90deg);
}

.sidebar-submenu {
  background-color: var(--sidebar-submenu-bg);
  padding: 4px 0;
}

.sidebar-subitem {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 14px 8px 26px;
  color: #8aa4af;
  text-decoration: none;
  font-size: 13px;
  border-left: 2px solid transparent;
  transition: all 0.15s ease;
}

.sidebar-subitem:hover {
  color: #ffffff;
  background-color: rgba(255, 255, 255, 0.04);
}

.sidebar-subitem.is-active {
  color: #ffffff;
  font-weight: 600;
  background-color: #364952;
  border-left-color: var(--color-primary);
}

.sidebar-subitem.is-active .sub-icon {
  color: #5dade2;
}

.sub-icon {
  font-size: 11px;
}

/* Main Content */
.staff-main {
  margin-top: var(--header-height);
  margin-left: var(--sidebar-width);
  min-height: calc(100vh - var(--header-height));
  transition: margin-left 0.2s ease;
}

.sidebar-collapsed .staff-main {
  margin-left: var(--sidebar-collapsed-width);
}

.content-header {
  padding: 14px 20px 10px;
}

.page-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-main);
}

.content-body {
  padding: 0 20px 24px;
}

/* Responsive Mobile (< 768px) */
@media (max-width: 767.98px) {
  .staff-logo {
    width: auto;
    padding: 0 14px;
  }
  .staff-sidebar {
    transform: translateX(-100%);
    width: var(--sidebar-width) !important;
  }
  .mobile-open .staff-sidebar {
    transform: translateX(0);
  }
  .staff-main {
    margin-left: 0 !important;
  }
  .mobile-backdrop {
    position: fixed;
    inset: var(--header-height) 0 0 0;
    background: rgba(0, 0, 0, 0.45);
    z-index: 1030;
  }
}
</style>
