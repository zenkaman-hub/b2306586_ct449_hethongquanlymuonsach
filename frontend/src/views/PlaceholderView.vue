<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => route.meta?.title || 'Chức năng đang triển khai')
const stageNote = computed(() => route.meta?.stage || 'Chặng tiếp theo')
</script>

<template>
  <div class="admin-card p-5 text-center">
    <div class="mb-3">
      <i class="fas fa-cubes fa-3x text-primary opacity-75"></i>
    </div>
    <h2 class="h5 fw-bold mb-2">{{ title }}</h2>
    <p class="text-muted small mb-0">
      Khung giao diện, định tuyến và phân quyền đã sẵn sàng. Nội dung nghiệp vụ màn hình này thuộc
      <strong>{{ stageNote }}</strong>.
    </p>
  </div>
</template>
