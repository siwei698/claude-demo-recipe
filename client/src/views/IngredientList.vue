<template>
  <div class="page">
    <h1 class="page-title">食材列表</h1>

    <!-- 分类筛选 -->
    <div class="filter-tabs">
      <button
        class="filter-tab"
        :class="{ active: activeCategory === '' }"
        @click="activeCategory = ''"
      >
        全部
      </button>
      <button
        v-for="cat in categories"
        :key="cat.code"
        class="filter-tab"
        :class="{ active: activeCategory === cat.code }"
        @click="activeCategory = cat.code"
      >
        {{ cat.icon }} {{ cat.name }}
      </button>
    </div>

    <!-- 食材卡片列表 -->
    <div v-if="filteredList.length" class="ingredient-list">
      <div
        v-for="item in filteredList"
        :key="item.id"
        class="ingredient-card"
        :class="{ 'ingredient-card-expired': item._status === 'expired' }"
      >
        <!-- 卡片上半部分 -->
        <div class="card-top">
          <div class="card-top-left">
            <span class="card-emoji">{{ getCategoryEmoji(item.category) }}</span>
            <span class="card-name">{{ item.name }}</span>
            <span
              class="card-category-tag"
              :class="getCategoryTagClass(item.category, item._status)"
            >{{ getCategoryName(item.category) }}</span>
          </div>
          <div class="card-top-right">
            <template v-if="item._status === 'expired'">
              <span class="expiry-main danger-text">已过期</span>
              <span class="expiry-sub">{{ Math.abs(item._remainingDays) }}天前</span>
            </template>
            <template v-else>
              <span class="expiry-main" :class="getExpiryNumClass(item._status)">{{ item._remainingDays }}</span>
              <span class="expiry-sub">剩余</span>
            </template>
          </div>
        </div>
        <!-- 卡片下半部分 -->
        <div class="card-bottom">
          <span class="card-qty">{{ item.quantity }} {{ item.unit }}</span>
          <div class="card-actions">
            <button class="btn btn-sm btn-consume" @click="openConsume(item)">消耗</button>
            <button
              class="btn btn-sm"
              :class="item._status === 'expired' ? 'btn-delete-expired' : 'btn-delete'"
              @click="openDelete(item)"
            >删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-icon">🥗</div>
      <p>暂无食材，去添加一些吧</p>
      <router-link to="/add" class="btn btn-primary" style="margin-top: 16px; text-decoration: none;">
        添加食材
      </router-link>
    </div>

    <!-- 消耗弹窗 -->
    <div v-if="consumeModal.show" class="modal-overlay" @click.self="consumeModal.show = false">
      <div class="modal-box">
        <div class="modal-title">消耗「{{ consumeModal.item?.name }}」</div>
        <p style="font-size: 13px; color: var(--color-text-secondary); margin-bottom: 12px;">
          当前库存: {{ consumeModal.item?.quantity }} {{ consumeModal.item?.unit }}
        </p>
        <input
          v-model.number="consumeModal.quantity"
          class="form-input"
          type="number"
          min="0.1"
          :max="consumeModal.item?.quantity"
          step="0.1"
          placeholder="输入消耗数量"
        />
        <div v-if="consumeModal.error" class="form-error">{{ consumeModal.error }}</div>
        <div class="modal-actions">
          <button class="btn btn-outline" @click="consumeModal.show = false">取消</button>
          <button class="btn btn-primary" @click="handleConsume">确认</button>
        </div>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div v-if="deleteModal.show" class="modal-overlay" @click.self="deleteModal.show = false">
      <div class="modal-box">
        <div class="modal-title">确认删除</div>
        <p style="text-align: center; font-size: 15px;">
          确定要删除「{{ deleteModal.item?.name }}」吗？
        </p>
        <div class="modal-actions">
          <button class="btn btn-outline" @click="deleteModal.show = false">取消</button>
          <button class="btn btn-danger" @click="handleDelete">删除</button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { getIngredients, getCategories, consumeIngredient, deleteIngredient } from '../api/index.js'
import { calcRemainingDays, getExpiryStatus } from '../utils/date.js'

const ingredients = ref([])
const categories = ref([])
const activeCategory = ref('')
const toast = ref('')

const consumeModal = reactive({ show: false, item: null, quantity: null, error: '' })
const deleteModal = reactive({ show: false, item: null })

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

function getCategoryTagClass(category, status) {
  if (status === 'expired' && category === 'meat') return 'tag-red'
  if (category === 'vegetable') return 'tag-green'
  if (category === 'tofu' || category === 'seasoning' || category === 'grain') return 'tag-orange'
  if (category === 'meat') return 'tag-green'
  if (category === 'seafood') return 'tag-green'
  if (category === 'egg') return 'tag-orange'
  if (category === 'fruit') return 'tag-green'
  if (category === 'dairy') return 'tag-orange'
  return 'tag-green'
}

function getExpiryNumClass(status) {
  if (status === 'safe') return 'safe-text'
  if (status === 'warning') return 'warning-text'
  return 'danger-text'
}

onMounted(() => loadData())

async function loadData() {
  try {
    const [list, cats] = await Promise.all([getIngredients(), getCategories()])
    categories.value = cats
    ingredients.value = list.map(item => ({
      ...item,
      _remainingDays: calcRemainingDays(item.expiryDate),
      _status: getExpiryStatus(calcRemainingDays(item.expiryDate), item.shelfLifeDays),
    }))
  } catch (e) {
    console.error('加载失败', e)
  }
}

const filteredList = computed(() => {
  let list = ingredients.value
  if (activeCategory.value) {
    list = list.filter(i => i.category === activeCategory.value)
  }
  return [...list].sort((a, b) => a._remainingDays - b._remainingDays)
})

function getCategoryName(code) {
  const cat = categories.value.find(c => c.code === code)
  return cat ? cat.name : code
}

function showToast(msg) {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 2000)
}

function openConsume(item) {
  consumeModal.show = true
  consumeModal.item = item
  consumeModal.quantity = null
  consumeModal.error = ''
}

async function handleConsume() {
  const qty = consumeModal.quantity
  if (!qty || qty <= 0) {
    consumeModal.error = '请输入大于0的数量'
    return
  }
  if (qty > consumeModal.item.quantity) {
    consumeModal.error = '消耗数量不能超过库存'
    return
  }
  try {
    await consumeIngredient(consumeModal.item.id, qty)
    consumeModal.show = false
    showToast('消耗成功')
    await loadData()
  } catch (e) {
    consumeModal.error = e.message || '操作失败'
  }
}

function openDelete(item) {
  deleteModal.show = true
  deleteModal.item = item
}

async function handleDelete() {
  try {
    await deleteIngredient(deleteModal.item.id)
    deleteModal.show = false
    showToast('删除成功')
    await loadData()
  } catch (e) {
    showToast(e.message || '删除失败')
    deleteModal.show = false
  }
}
</script>

<style scoped>
.ingredient-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ingredient-card {
  background: #F6F7F8;
  border-radius: 14px;
  padding: 16px;
}

.ingredient-card-expired {
  background: #FFF1F0 !important;
}

/* 卡片上半部分 */
.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-top-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card-emoji {
  font-size: 22px;
  line-height: 1;
}

.card-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.card-category-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  height: 20px;
  padding: 0 8px;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.tag-green {
  background: #F0FDF4;
  color: #22C55E;
}

.tag-orange {
  background: #FFFBEB;
  color: #D97706;
}

.tag-red {
  background: #FFF1F0;
  color: #ff4d4f;
  border: 1px solid #ff4d4f;
}

/* 右侧天数 */
.card-top-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
}

.expiry-main {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
}

.safe-text { color: #52c41a; }
.warning-text { color: #faad14; }
.danger-text { color: #ff4d4f; }

.expiry-sub {
  font-size: 11px;
  color: #6B7280;
}

/* 卡片下半部分 */
.card-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-qty {
  font-size: 13px;
  color: #6B7280;
}

.card-actions {
  display: flex;
  gap: 8px;
}

.btn-consume {
  background: #FFFFFF;
  color: #6B7280;
  border: 1px solid #E5E7EB;
  font-size: 12px;
  height: 32px;
  min-height: 32px;
  border-radius: 8px;
}

.btn-consume:active {
  background: #F6F7F8;
}

.btn-delete {
  background: #FFFFFF;
  color: #ff4d4f;
  border: 1px solid #E5E7EB;
  font-size: 12px;
  height: 32px;
  min-height: 32px;
  border-radius: 8px;
}

.btn-delete:active {
  background: #FFF1F0;
}

.btn-delete-expired {
  background: #ff4d4f;
  color: #FFFFFF;
  border: none;
  font-size: 12px;
  height: 32px;
  min-height: 32px;
  border-radius: 8px;
}

.btn-delete-expired:active {
  opacity: 0.85;
}
</style>
