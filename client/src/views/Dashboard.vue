<template>
  <div class="page dashboard">
    <!-- 顶部标题栏 -->
    <div class="page-header">
      <h1 class="header-title">食材管家</h1>
      <span class="header-bell">
        <Bell :size="22" color="#1A1A1A" />
      </span>
    </div>

    <!-- 库存总数卡片 -->
    <div class="hero-card">
      <div class="hero-left">
        <div class="hero-label">食材库存总数</div>
        <div class="hero-number">{{ stats.total }}</div>
      </div>
      <div class="hero-right">
        <Package :size="48" color="#FFFFFF" :stroke-width="1.5" />
      </div>
    </div>

    <!-- 保质期状态 -->
    <h3 class="section-title">保质期状态</h3>
    <div class="status-row">
      <div class="status-card status-card-safe">
        <span class="status-num safe-num">{{ stats.safe }}</span>
        <span class="status-label safe-label">安全</span>
      </div>
      <div class="status-card status-card-warning">
        <span class="status-num warning-num">{{ stats.warning }}</span>
        <span class="status-label warning-label">即将过期</span>
      </div>
      <div class="status-card status-card-danger">
        <span class="status-num danger-num">{{ stats.expired }}</span>
        <span class="status-label danger-label">已过期</span>
      </div>
    </div>

    <!-- 即将过期预警 -->
    <div v-if="alertList.length" class="alert-section">
      <div class="alert-header">
        <h3 class="section-title" style="margin-bottom: 0;">即将过期预警</h3>
        <router-link to="/list" class="view-all">查看全部 &gt;</router-link>
      </div>
      <div class="alert-list">
        <div
          v-for="item in alertList"
          :key="item.id"
          class="alert-item"
          :class="{
            'alert-item-warning': item._status === 'warning',
            'alert-item-danger': item._status === 'expired',
          }"
        >
          <div class="alert-left">
            <span class="alert-emoji">{{ getCategoryEmoji(item.category) }}</span>
            <span class="alert-name">{{ item.name }}</span>
          </div>
          <span
            class="alert-days"
            :class="{
              'days-warning': item._status === 'warning',
              'days-danger': item._status === 'expired',
            }"
          >
            <template v-if="item._status === 'expired'">已过期 {{ Math.abs(item._remainingDays) }} 天</template>
            <template v-else>剩余 {{ item._remainingDays }} 天</template>
          </span>
        </div>
      </div>
    </div>

    <!-- 无预警时提示 -->
    <div v-if="!alertList.length && ingredients.length" class="all-good-card">
      <span>所有食材状态良好！</span>
    </div>

    <!-- 底部操作按钮 -->
    <div class="action-row">
      <router-link to="/add" class="btn btn-primary action-btn">
        <Plus :size="18" />
        <span>添加食材</span>
      </router-link>
      <router-link to="/recipe" class="btn btn-outline action-btn">
        <ChefHat :size="18" />
        <span>生成菜谱</span>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getIngredients } from '../api/index.js'
import { calcRemainingDays, getExpiryStatus } from '../utils/date.js'
import { Bell, Package, Plus, ChefHat } from 'lucide-vue-next'

const ingredients = ref([])

const categoryEmojiMap = {
  vegetable: '🥬',
  meat: '🥩',
  seafood: '🐟',
  egg: '🥚',
  tofu: '🫘',
  grain: '🍚',
  seasoning: '🧂',
  fruit: '🍎',
  dairy: '🥛',
}

function getCategoryEmoji(category) {
  return categoryEmojiMap[category] || '🥗'
}

onMounted(async () => {
  try {
    const list = await getIngredients()
    ingredients.value = list.map(item => ({
      ...item,
      _remainingDays: calcRemainingDays(item.expiryDate),
      _status: getExpiryStatus(
        calcRemainingDays(item.expiryDate),
        item.shelfLifeDays
      ),
    }))
  } catch (e) {
    console.error('获取食材失败', e)
  }
})

const stats = computed(() => {
  const list = ingredients.value
  return {
    total: list.length,
    safe: list.filter(i => i._status === 'safe').length,
    warning: list.filter(i => i._status === 'warning').length,
    expired: list.filter(i => i._status === 'expired').length,
  }
})

const alertList = computed(() =>
  ingredients.value
    .filter(i => i._status === 'expired' || i._status === 'warning')
    .sort((a, b) => a._remainingDays - b._remainingDays)
)
</script>

<style scoped>
.dashboard {
  padding-top: 8px;
}

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0 16px;
}

.header-title {
  font-family: 'Bricolage Grotesque', sans-serif;
  font-size: 24px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.header-bell {
  cursor: pointer;
  display: flex;
  align-items: center;
}

/* 库存总数卡片 */
.hero-card {
  background: #22C55E;
  border-radius: 16px;
  height: 100px;
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.hero-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hero-label {
  font-size: 14px;
  font-weight: 500;
  color: #FFFFFF;
}

.hero-number {
  font-size: 36px;
  font-weight: 800;
  color: #FFFFFF;
  line-height: 1.1;
}

.hero-right {
  opacity: 0.3;
  display: flex;
  align-items: center;
}

/* 保质期状态卡片 */
.status-row {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}

.status-card {
  flex: 1;
  border-radius: 12px;
  height: 72px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.status-card-safe {
  background: #F0FDF4;
}

.status-card-warning {
  background: #FFFBEB;
}

.status-card-danger {
  background: #FFF1F0;
}

.status-num {
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
}

.safe-num { color: #52c41a; }
.warning-num { color: #faad14; }
.danger-num { color: #ff4d4f; }

.status-label {
  font-size: 12px;
  font-weight: 500;
}

.safe-label { color: #52c41a; }
.warning-label { color: #faad14; }
.danger-label { color: #ff4d4f; }

/* 即将过期预警 */
.alert-section {
  margin-bottom: 16px;
}

.alert-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.view-all {
  font-size: 12px;
  color: #22C55E;
  text-decoration: none;
  font-weight: 500;
}

.alert-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alert-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 12px;
  height: 56px;
  padding: 0 16px;
}

.alert-item-warning {
  background: #FFFBEB;
}

.alert-item-danger {
  background: #FFF1F0;
}

.alert-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.alert-emoji {
  font-size: 16px;
  line-height: 1;
}

.alert-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.alert-days {
  font-size: 12px;
  font-weight: 500;
}

.days-warning {
  color: #faad14;
}

.days-danger {
  color: #ff4d4f;
}

/* 全部安全 */
.all-good-card {
  text-align: center;
  padding: 24px;
  color: var(--color-primary);
  font-size: 15px;
  font-weight: 500;
  background: var(--color-primary-bg);
  border-radius: 12px;
  margin-bottom: 16px;
}

/* 底部操作按钮 */
.action-row {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.action-btn {
  flex: 1;
  text-decoration: none;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  height: 48px;
  min-height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
</style>
