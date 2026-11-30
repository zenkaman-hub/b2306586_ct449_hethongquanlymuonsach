<script setup>
import { useToastStore } from '@/stores/toast.store'

const toastStore = useToastStore()

function getIcon(type) {
  const icons = {
    success: 'fa-circle-check',
    danger: 'fa-circle-exclamation',
    warning: 'fa-triangle-exclamation',
    info: 'fa-circle-info',
  }
  return icons[type] || 'fa-circle-info'
}
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <TransitionGroup name="toast-fade">
        <div
          v-for="item in toastStore.items"
          :key="item.id"
          class="toast-card"
          :class="`toast-${item.type}`"
          role="alert"
        >
          <i class="fas toast-icon" :class="getIcon(item.type)"></i>
          <div class="toast-message">{{ item.message }}</div>
          <button
            type="button"
            class="toast-close"
            aria-label="Đóng thông báo"
            @click="toastStore.remove(item.id)"
          >
            <i class="fas fa-xmark"></i>
          </button>
          <div
            v-if="item.duration > 0"
            class="toast-progress"
            :style="{ animationDuration: `${item.duration}ms` }"
          ></div>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  top: 64px;
  right: 20px;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 380px;
  width: calc(100vw - 32px);
}

.toast-card {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 5px;
  color: #ffffff;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.16);
  font-size: 13.5px;
}

.toast-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  background-color: rgba(255, 255, 255, 0.55);
  transform-origin: left center;
  animation: toastProgress linear forwards;
}

@keyframes toastProgress {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.toast-success {
  background-color: var(--color-success);
}
.toast-danger {
  background-color: var(--color-danger);
}
.toast-warning {
  background-color: var(--color-warning);
}
.toast-info {
  background-color: var(--color-primary);
}

.toast-icon {
  margin-top: 2px;
  font-size: 16px;
}

.toast-message {
  flex: 1;
  word-break: break-word;
}

.toast-close {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.85);
  padding: 0 2px;
  cursor: pointer;
}
.toast-close:hover {
  color: #ffffff;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: all 0.22s ease;
}
.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
</style>
