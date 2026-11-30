<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  title: { type: String, default: 'Xác nhận thao tác' },
  message: { type: String, default: 'Bạn có chắc chắn muốn thực hiện thao tác này?' },
  confirmText: { type: String, default: 'Xác nhận' },
  cancelText: { type: String, default: 'Hủy bỏ' },
  confirmVariant: { type: String, default: 'danger' },
  requireReason: { type: Boolean, default: false },
  reasonLabel: { type: String, default: 'Lý do thực hiện' },
  reasonPlaceholder: { type: String, default: 'Nhập lý do chi tiết...' },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['confirm', 'cancel'])

const reason = ref('')
const reasonError = ref('')

watch(
  () => props.show,
  (val) => {
    if (val) {
      reason.value = ''
      reasonError.value = ''
    }
  }
)

function handleConfirm() {
  if (props.requireReason && !reason.value.trim()) {
    reasonError.value = 'Vui lòng nhập lý do trước khi xác nhận.'
    return
  }
  reasonError.value = ''
  emit('confirm', reason.value.trim())
}

function handleCancel() {
  if (props.loading) return
  emit('cancel')
}

function handleKeydown(event) {
  if (event.key === 'Escape' && props.show && !props.loading) {
    handleCancel()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="confirm-backdrop" @click.self="handleCancel">
      <div class="confirm-dialog modal-animate" role="dialog" aria-modal="true">
        <div class="confirm-header d-flex justify-content-between align-items-center">
          <h5 class="mb-0 fw-semibold">
            <i class="fas fa-circle-question me-2 text-warning"></i>{{ title }}
          </h5>
          <button
            type="button"
            class="btn-close"
            aria-label="Đóng"
            :disabled="loading"
            @click="handleCancel"
          ></button>
        </div>

        <div class="confirm-body">
          <p class="mb-0 text-secondary">{{ message }}</p>

          <div v-if="requireReason" class="mt-3">
            <label class="form-label">
              {{ reasonLabel }} <span class="text-danger">*</span>
            </label>
            <textarea
              v-model="reason"
              rows="3"
              class="form-control"
              :class="{ 'is-invalid': reasonError }"
              :placeholder="reasonPlaceholder"
              :disabled="loading"
            ></textarea>
            <div v-if="reasonError" class="invalid-feedback">{{ reasonError }}</div>
          </div>
        </div>

        <div class="confirm-footer d-flex justify-content-end gap-2">
          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="loading"
            @click="handleCancel"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            class="btn"
            :class="`btn-${confirmVariant}`"
            :disabled="loading"
            @click="handleConfirm"
          >
            <i v-if="loading" class="fas fa-spinner fa-spin me-1"></i>
            {{ loading ? 'Đang xử lý...' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1080;
  padding: 16px;
}

.confirm-dialog {
  background: #ffffff;
  border-radius: 6px;
  width: 100%;
  max-width: 460px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.confirm-header {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border-color);
  background: #f8f9fa;
}

.confirm-body {
  padding: 18px;
}

.confirm-footer {
  padding: 12px 18px;
  border-top: 1px solid var(--border-color);
  background: #f8f9fa;
}
</style>
