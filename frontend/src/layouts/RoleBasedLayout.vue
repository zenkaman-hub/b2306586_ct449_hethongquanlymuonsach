<script setup>
import { useAuthStore } from '@/stores/auth.store'
import ReaderLayout from '@/layouts/ReaderLayout.vue'
import StaffLayout from '@/layouts/StaffLayout.vue'

const authStore = useAuthStore()
</script>

<template>
  <StaffLayout v-if="authStore.isStaff" />
  <ReaderLayout v-else />
</template>
