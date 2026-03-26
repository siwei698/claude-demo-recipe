<template>
  <div class="app">
    <router-view />
    <nav class="tab-bar">
      <router-link
        v-for="tab in tabs"
        :key="tab.path"
        :to="tab.path"
        class="tab-item"
        :class="{ active: isActive(tab.path) }"
      >
        <span class="tab-icon">
          <component :is="tab.icon" :size="20" />
        </span>
        <span class="tab-label">{{ tab.label }}</span>
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { House, ScanLine, Package, ChefHat } from 'lucide-vue-next'

const route = useRoute()

const tabs = [
  { path: '/', icon: House, label: '首页' },
  { path: '/add', icon: ScanLine, label: '录入' },
  { path: '/list', icon: Package, label: '食材' },
  { path: '/recipe', icon: ChefHat, label: '菜谱' },
]

function isActive(path) {
  return route.path === path
}
</script>

<style scoped>
.app {
  min-height: 100vh;
}
</style>
