<script setup>
import { computed } from 'vue'

const props = defineProps({
  page: { type: Number, default: 1 },
  limit: { type: Number, default: 10 },
  totalItems: { type: Number, default: 0 },
  totalPages: { type: Number, default: 1 },
})

const emit = defineEmits(['change-page'])

const startItem = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.page - 1) * props.limit + 1
})

const endItem = computed(() => Math.min(props.page * props.limit, props.totalItems))

const visiblePages = computed(() => {
  const pages = []
  const total = Math.max(1, props.totalPages)
  const start = Math.max(1, props.page - 2)
  const end = Math.min(total, props.page + 2)
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  return pages
})

function goTo(p) {
  if (p < 1 || p > props.totalPages || p === props.page) return
  emit('change-page', p)
}
</script>

<template>
  <div
    class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-top bg-light"
  >
    <div class="text-muted small tabular-nums">
      <template v-if="totalItems > 0">
        Hiển thị <strong>{{ startItem }}–{{ endItem }}</strong> /
        <strong>{{ totalItems }}</strong> bản ghi
      </template>
      <template v-else>Không có bản ghi nào</template>
    </div>

    <nav v-if="totalPages > 1" aria-label="Phân trang">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" :class="{ disabled: page <= 1 }">
          <button
            class="page-link"
            type="button"
            :disabled="page <= 1"
            @click="goTo(page - 1)"
          >
            &laquo; Trước
          </button>
        </li>

        <li
          v-for="p in visiblePages"
          :key="p"
          class="page-item"
          :class="{ active: p === page }"
        >
          <button
            class="page-link tabular-nums"
            type="button"
            :disabled="p === page"
            @click="goTo(p)"
          >
            {{ p }}
          </button>
        </li>

        <li class="page-item" :class="{ disabled: page >= totalPages }">
          <button
            class="page-link"
            type="button"
            :disabled="page >= totalPages"
            @click="goTo(page + 1)"
          >
            Sau &raquo;
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.page-item.active .page-link {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: #ffffff;
  font-weight: 600;
}
.page-link {
  color: var(--color-primary);
}
.page-item.disabled .page-link {
  color: #adb5bd;
  cursor: not-allowed;
}
</style>
