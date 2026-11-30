<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useToastStore } from '@/stores/toast.store'
import { formatCurrency, getInitials } from '@/utils/format'

const router = useRouter()
const authStore = useAuthStore()
const toastStore = useToastStore()

const showUserMenu = ref(false)
const showMobileNav = ref(false)
const userMenuRef = ref(null)

const initials = computed(() => getInitials(authStore.displayName))
const unpaidFine = computed(() => Number(authStore.hoSo?.tongTienPhatChuaTra || 0))
const activeLoans = computed(() => Number(authStore.hoSo?.soSachDangMuon || 0))

function handleDocumentClick(event) {
  if (showUserMenu.value && userMenuRef.value && !userMenuRef.value.contains(event.target)) {
    showUserMenu.value = false
  }
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape') {
    showUserMenu.value = false
    showMobileNav.value = false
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
  showUserMenu.value = false
  await authStore.logout()
  toastStore.info('Bạn đã đăng xuất khỏi hệ thống.')
  router.push('/login')
}
</script>

<template>
  <div class="reader-shell d-flex flex-column min-vh-100">
    <!-- Top Navbar -->
    <header class="reader-navbar sticky-top">
      <div class="container d-flex align-items-center justify-content-between h-100">
        <!-- Logo -->
        <RouterLink
          :to="authStore.isReader ? '/reader/books' : '/books'"
          class="navbar-brand-custom text-decoration-none"
        >
          <i class="fas fa-book-open-reader me-2"></i>
          <span>THƯ VIỆN</span>
        </RouterLink>

        <!-- Center Navigation -->
        <nav class="reader-nav-links d-none d-md-flex align-items-center h-100">
          <RouterLink
            :to="authStore.isReader ? '/reader/books' : '/books'"
            class="reader-nav-link"
            active-class="is-active"
          >
            <i class="fas fa-book me-1"></i>Tra cứu sách
          </RouterLink>

          <template v-if="authStore.isReader">
            <RouterLink
              to="/reader/loans"
              class="reader-nav-link"
              active-class="is-active"
            >
              <i class="fas fa-book-reader me-1"></i>Phiếu mượn của tôi
              <span v-if="activeLoans > 0" class="badge bg-warning text-dark ms-1">
                {{ activeLoans }}
              </span>
            </RouterLink>

            <RouterLink
              to="/reader/fines"
              class="reader-nav-link"
              active-class="is-active"
            >
              <i class="fas fa-file-invoice-dollar me-1"></i>Khoản phạt
              <span v-if="unpaidFine > 0" class="badge bg-danger ms-1">!</span>
            </RouterLink>
          </template>

          <RouterLink
            v-if="authStore.isStaff"
            to="/staff/dashboard"
            class="reader-nav-link"
          >
            <i class="fas fa-gauge-high me-1"></i>Về trang Quản trị
          </RouterLink>
        </nav>

        <!-- Right Actions -->
        <div class="d-flex align-items-center gap-2">
          <!-- Guest mode -->
          <template v-if="!authStore.isAuthenticated">
            <RouterLink to="/login" class="btn btn-sm btn-outline-light">
              <i class="fas fa-right-to-bracket me-1"></i>Đăng nhập
            </RouterLink>
            <RouterLink to="/register" class="btn btn-sm btn-light text-primary fw-semibold">
              <i class="fas fa-user-plus me-1"></i>Đăng ký
            </RouterLink>
          </template>

          <!-- Authenticated Dropdown -->
          <div v-else ref="userMenuRef" class="position-relative">
            <button
              type="button"
              class="user-trigger-btn"
              @click="showUserMenu = !showUserMenu"
            >
              <span class="user-avatar">{{ initials }}</span>
              <span class="d-none d-sm-inline text-start">
                <span class="d-block fw-semibold lh-1">{{ authStore.displayName }}</span>
                <small v-if="authStore.hoSo?.maDocGia" class="opacity-75">
                  {{ authStore.hoSo.maDocGia }}
                </small>
              </span>
              <i class="fas fa-chevron-down small ms-1"></i>
            </button>

            <div v-if="showUserMenu" class="user-dropdown modal-animate">
              <RouterLink
                v-if="authStore.isReader"
                to="/reader/profile"
                class="dropdown-item-custom"
                active-class="is-active"
                @click="showUserMenu = false"
              >
                <i class="fas fa-id-card me-2"></i>Hồ sơ cá nhân
              </RouterLink>
              <RouterLink
                v-if="authStore.isStaff"
                to="/staff/dashboard"
                class="dropdown-item-custom"
                @click="showUserMenu = false"
              >
                <i class="fas fa-gauge-high me-2"></i>Khu vực quản trị
              </RouterLink>
              <RouterLink
                to="/change-password"
                class="dropdown-item-custom"
                active-class="is-active"
                @click="showUserMenu = false"
              >
                <i class="fas fa-key me-2"></i>Đổi mật khẩu
              </RouterLink>
              <div class="dropdown-divider my-1"></div>
              <button
                type="button"
                class="dropdown-item-custom text-danger w-100 text-start border-0 bg-transparent"
                @click="handleLogout"
              >
                <i class="fas fa-right-from-bracket me-2"></i>Đăng xuất
              </button>
            </div>
          </div>

          <!-- Mobile menu toggle -->
          <button
            type="button"
            class="btn btn-sm btn-outline-light d-md-none"
            aria-label="Mở menu"
            @click="showMobileNav = !showMobileNav"
          >
            <i class="fas fa-bars"></i>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Nav -->
      <div v-if="showMobileNav" class="mobile-nav d-md-none">
        <RouterLink
          :to="authStore.isReader ? '/reader/books' : '/books'"
          class="mobile-nav-link"
          active-class="is-active"
          @click="showMobileNav = false"
        >
          <i class="fas fa-book me-2"></i>Tra cứu sách
        </RouterLink>
        <template v-if="authStore.isReader">
          <RouterLink
            to="/reader/loans"
            class="mobile-nav-link"
            active-class="is-active"
            @click="showMobileNav = false"
          >
            <i class="fas fa-book-reader me-2"></i>Phiếu mượn của tôi
          </RouterLink>
          <RouterLink
            to="/reader/fines"
            class="mobile-nav-link"
            active-class="is-active"
            @click="showMobileNav = false"
          >
            <i class="fas fa-file-invoice-dollar me-2"></i>Khoản phạt của tôi
          </RouterLink>
        </template>
      </div>
    </header>

    <!-- BR-04: Banner cảnh báo Độc giả bị hạn chế quyền mượn -->
    <div v-if="authStore.isReaderRestricted" class="restricted-banner">
      <div class="container d-flex flex-wrap align-items-center justify-content-between gap-2 py-2">
        <div class="d-flex align-items-start gap-2">
          <i class="fas fa-triangle-exclamation text-warning fs-5 mt-1"></i>
          <div>
            <strong>Tài khoản của bạn hiện đang bị hạn chế quyền mượn sách mới.</strong>
            <span v-if="authStore.hoSo?.lyDoHanCheMuon">
              Lý do: <em>{{ authStore.hoSo.lyDoHanCheMuon }}</em>.
            </span>
            <span class="d-block small">
              Bạn vẫn có thể tra cứu sách, xem lịch sử mượn và liên hệ thủ thư để giải quyết.
              <template v-if="unpaidFine > 0">
                Tổng nợ phạt hiện tại: <strong class="text-danger">{{ formatCurrency(unpaidFine) }}</strong>.
              </template>
            </span>
          </div>
        </div>
        <RouterLink
          v-if="unpaidFine > 0"
          to="/reader/fines"
          class="btn btn-sm btn-warning fw-semibold"
        >
          Xem khoản phạt
        </RouterLink>
      </div>
    </div>

    <!-- Main Content -->
    <main class="flex-grow-1 py-4">
      <div class="container">
        <RouterView />
      </div>
    </main>

    <!-- Footer -->
    <footer class="reader-footer py-3 bg-white border-top text-muted small">
      <div class="container d-flex flex-wrap justify-content-between gap-2">
        <span>
          <i class="fas fa-book-open-reader me-1 text-primary"></i>
          <strong>THƯ VIỆN</strong> — Hệ thống Quản lý Mượn Trả Sách
        </span>
        <span>Học phần CT449 — Phát triển Ứng dụng Web</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.reader-navbar {
  height: 58px;
  background-color: var(--color-primary);
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  z-index: 1030;
}

.navbar-brand-custom {
  color: #ffffff;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.4px;
  display: inline-flex;
  align-items: center;
}

.reader-nav-links {
  gap: 6px;
}

.reader-nav-link {
  color: rgba(255, 255, 255, 0.88);
  text-decoration: none;
  padding: 0 14px;
  height: 100%;
  display: inline-flex;
  align-items: center;
  font-weight: 500;
  border-bottom: 3px solid transparent;
  transition: all 0.18s ease;
}

.reader-nav-link:hover {
  color: #ffffff;
  background-color: rgba(255, 255, 255, 0.1);
}

.reader-nav-link.is-active {
  color: #ffffff;
  font-weight: 600;
  background-color: rgba(255, 255, 255, 0.16);
  border-bottom-color: #ffffff;
}

.user-trigger-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.25);
  color: #ffffff;
  border-radius: 6px;
  padding: 4px 10px;
  cursor: pointer;
  transition: background 0.15s;
}
.user-trigger-btn:hover {
  background: rgba(255, 255, 255, 0.22);
}

.user-avatar {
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

.user-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  min-width: 200px;
  background: #ffffff;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  padding: 6px 0;
  z-index: 1040;
}

.dropdown-item-custom {
  display: block;
  padding: 8px 14px;
  color: var(--text-main);
  text-decoration: none;
  font-size: 13.5px;
  transition: background 0.15s;
}
.dropdown-item-custom:hover,
.dropdown-item-custom.is-active {
  background-color: #f0f7fc;
  color: var(--color-primary);
  font-weight: 500;
}

.mobile-nav {
  background-color: var(--color-primary-dark);
  padding: 8px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mobile-nav-link {
  color: rgba(255, 255, 255, 0.9);
  text-decoration: none;
  padding: 8px 10px;
  border-radius: 4px;
}
.mobile-nav-link.is-active {
  background-color: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  font-weight: 600;
}

.restricted-banner {
  background-color: #fff3cd;
  border-bottom: 1px solid #ffe69c;
  border-left: 4px solid var(--color-warning);
  color: #856404;
}
</style>
