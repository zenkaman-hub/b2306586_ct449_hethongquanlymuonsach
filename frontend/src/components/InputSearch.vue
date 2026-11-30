<script setup>
defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Nhập nội dung cần tìm...' },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'submit'])

function onInput(event) {
  emit('update:modelValue', event.target.value)
}

function onSubmit() {
  emit('submit')
}
</script>

<template>
  <div class="input-group input-search">
    <input
      type="text"
      class="form-control"
      :placeholder="placeholder"
      :value="modelValue"
      @input="onInput"
      @keyup.enter="onSubmit"
    />
    <button
      class="btn btn-primary"
      type="button"
      :disabled="loading"
      @click="onSubmit"
    >
      <i class="fas" :class="loading ? 'fa-spinner fa-spin' : 'fa-search'"></i>
      <span class="d-none d-sm-inline ms-1">Tìm kiếm</span>
    </button>
  </div>
</template>

<style scoped>
.input-search {
  max-width: 360px;
}
</style>
