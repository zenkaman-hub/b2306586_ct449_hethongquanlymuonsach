import { defineStore } from 'pinia'
import { ref } from 'vue'

let nextId = 1

export const useToastStore = defineStore('toast', () => {
  const items = ref([])

  function show({ message, type = 'info', duration = 3500 }) {
    const id = nextId++
    items.value.push({ id, message, type, duration })
    if (duration > 0) {
      setTimeout(() => remove(id), duration)
    }
    return id
  }

  function remove(id) {
    items.value = items.value.filter((t) => t.id !== id)
  }

  const success = (message, duration) => show({ message, type: 'success', duration })
  const error = (message, duration = 4500) => show({ message, type: 'danger', duration })
  const warning = (message, duration) => show({ message, type: 'warning', duration })
  const info = (message, duration) => show({ message, type: 'info', duration })

  return { items, show, remove, success, error, warning, info }
})
