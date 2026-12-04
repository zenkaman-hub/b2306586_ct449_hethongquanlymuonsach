<script setup>
import { RouterLink, RouterView } from 'vue-router'
import authBg from '@/assets/backround.jpeg'
</script>

<template>
  <div class="auth-wrapper" :style="{ backgroundImage: `url(${authBg})` }">
    <div class="auth-overlay"></div>

    <div class="auth-container">
      <div class="text-center mb-3">
        <RouterLink to="/books" class="auth-brand text-decoration-none">
          <span class="brand-icon">
            <i class="fas fa-book-open-reader"></i>
          </span>
          <span class="brand-title">THƯ VIỆN</span>
        </RouterLink>
      </div>

      <RouterView />

      <div class="text-center mt-3 small">
        <RouterLink to="/books" class="auth-back-link text-decoration-none">
          <i class="fas fa-arrow-left me-1"></i>Quay lại trang tra cứu sách công khai
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth-wrapper {
  position: relative;
  min-height: 100vh;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 16px;
  overflow: hidden;
}

.auth-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    rgba(16, 33, 52, 0.58) 0%,
    rgba(24, 52, 78, 0.45) 50%,
    rgba(15, 28, 42, 0.62) 100%
  );
  backdrop-filter: blur(2px);
  z-index: 0;
}

.auth-container {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 660px;
}

.auth-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background-color: var(--color-primary);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28);
}

.brand-title {
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 0.8px;
}

.auth-container :deep(.admin-card) {
  background-color: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-top: 4px solid var(--color-primary);
  border-radius: 10px;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.28);
}

.auth-back-link {
  display: inline-flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.92);
  background: rgba(0, 0, 0, 0.28);
  padding: 6px 14px;
  border-radius: 999px;
  backdrop-filter: blur(4px);
  transition: background-color 0.18s ease, color 0.18s ease;
}

.auth-back-link:hover {
  background: rgba(0, 0, 0, 0.45);
  color: #ffffff;
}
</style>
