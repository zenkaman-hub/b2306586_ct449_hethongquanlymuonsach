<script setup>
import { computed } from 'vue'
import { ENUM_MAPS } from '@/utils/constants'

const props = defineProps({
  type: { type: String, required: true },
  value: { type: String, default: '' },
})

const info = computed(() => {
  const map = ENUM_MAPS[props.type] || {}
  return map[props.value] || { label: props.value || '—', variant: 'secondary' }
})

const badgeClass = computed(() => {
  const map = {
    primary: 'bg-primary',
    success: 'bg-success',
    warning: 'bg-warning text-dark',
    danger: 'bg-danger',
    'dark-danger': 'bg-danger-dark text-white',
    info: 'bg-info text-white',
    secondary: 'bg-secondary',
    admin: 'badge-admin',
  }
  return map[info.value.variant] || 'bg-secondary'
})
</script>

<template>
  <span class="badge status-badge" :class="badgeClass">
    {{ info.label }}
  </span>
</template>

<style scoped>
.status-badge {
  font-weight: 500;
  font-size: 12px;
  padding: 5px 9px;
  border-radius: 4px;
  letter-spacing: 0.15px;
}
.bg-danger-dark {
  background-color: #a71d2a !important;
}
</style>
