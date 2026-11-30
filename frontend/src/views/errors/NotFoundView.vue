<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = useRouter()
const authStore = useAuthStore()
</script>

<template>
  <div class="min-vh-100 d-flex align-items-center justify-content-center p-3">
    <div class="admin-card text-center p-5" style="max-width: 460px; width: 100%">
      <div class="display-3 fw-bold text-primary mb-2">404</div>
      <h2 class="h5 fw-bold mb-2">Không tìm thấy trang</h2>
      <p class="text-muted small mb-4">
        Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
      </p>
      <div class="d-flex justify-content-center gap-2">
        <button type="button" class="btn btn-outline-secondary" @click="router.back()">
          <i class="fas fa-arrow-left me-1"></i>Quay lại
        </button>
        <button
          type="button"
          class="btn btn-primary"
          @click="router.push(authStore.defaultHomeRoute)"
        >
          <i class="fas fa-house me-1"></i>Về trang chủ
        </button>
      </div>
    </div>
  </div>
</template>
