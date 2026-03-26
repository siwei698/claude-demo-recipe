<template>
  <div class="page">
    <!-- 标题行 -->
    <div class="recipe-header">
      <h1 class="page-title" style="margin-bottom: 0;">菜谱推荐</h1>
      <button class="history-btn" @click="toggleHistory">
        <Clock3 :size="14" color="#6B7280" />
        <span>历史</span>
      </button>
    </div>

    <!-- 食材概览（可折叠） -->
    <div class="overview-card" @click="showOverview = !showOverview">
      <div class="overview-header">
        <span class="overview-title">当前可用食材</span>
        <span class="collapse-arrow" :class="{ open: showOverview }">
          <ChevronUp :size="16" color="#6B7280" />
        </span>
      </div>
      <div v-if="showOverview" class="overview-pills" @click.stop>
        <div v-if="!ingredients.length" class="overview-empty">
          暂无食材，请先去添加
        </div>
        <span
          v-for="item in sortedIngredients"
          :key="item.id"
          class="overview-pill"
        >
          <span class="pill-emoji">{{ getCategoryEmoji(item.category) }}</span>
          <span class="pill-text">{{ item.name }}</span>
        </span>
      </div>
    </div>

    <!-- 偏好设置 -->
    <h3 class="section-title">偏好设置</h3>
    <div class="prefs-section">
      <div class="form-group">
        <label class="form-label">口味偏好</label>
        <input v-model="form.preference" class="form-input" placeholder="如：清淡、麻辣、酸甜" />
      </div>

      <div class="form-group">
        <label class="form-label">烹饪难度</label>
        <div class="difficulty-options">
          <button
            v-for="d in difficulties"
            :key="d.value"
            class="difficulty-btn"
            :class="{ active: form.difficulty === d.value }"
            @click="form.difficulty = d.value"
          >
            {{ d.label }}
          </button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">用餐人数</label>
        <div class="servings-control">
          <button class="stepper-btn stepper-minus" @click="form.servings = Math.max(1, form.servings - 1)">-</button>
          <span class="servings-num">{{ form.servings }}</span>
          <button class="stepper-btn stepper-plus" @click="form.servings++">+</button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">其他要求</label>
        <textarea v-model="form.extra" class="form-textarea" placeholder="如：不要放辣椒、低脂低盐..."></textarea>
      </div>

      <button
        class="btn btn-primary btn-block generate-btn"
        :disabled="loading || !ingredients.length"
        @click="handleGenerate"
      >
        <Sparkles :size="20" />
        <span>{{ loading ? '生成中...' : '生成推荐' }}</span>
      </button>
    </div>

    <!-- 加载动画 -->
    <div v-if="loading && !recipeContent" class="loading-card">
      <div class="loading-dots">
        <span></span><span></span><span></span>
      </div>
      <p class="loading-text">AI 正在为您生成菜谱...</p>
    </div>

    <!-- 菜谱结果 -->
    <div v-if="recipeContent" class="recipe-result">
      <h3 class="section-title">推荐菜谱</h3>
      <div class="result-card">
        <div class="recipe-dish-name">🍳 西红柿炒鸡蛋</div>
        <div class="recipe-tags-row">
          <span class="recipe-meta-tag">
            <Timer :size="12" color="#22C55E" />
            <span>15分钟</span>
          </span>
          <span class="recipe-meta-tag">
            <Gauge :size="12" color="#22C55E" />
            <span>简单</span>
          </span>
        </div>
        <div class="recipe-section-label">食材用量</div>
        <div class="recipe-section-content">{{ recipeContent }}</div>
        <div class="recipe-section-label">烹饪步骤</div>
        <div class="recipe-section-content">请根据AI生成内容查看完整步骤</div>
      </div>
    </div>

    <!-- 历史推荐 -->
    <div v-if="showHistory" class="history-section">
      <h3 class="section-title" style="margin-top: 8px;">历史推荐</h3>
      <div v-if="!historyList.length" class="history-empty">
        暂无历史推荐
      </div>
      <div
        v-for="record in historyList"
        :key="record.id"
        class="history-card"
        @click="expandedHistory = expandedHistory === record.id ? null : record.id"
      >
        <div class="history-header">
          <span class="history-date">{{ formatDateStr(record.createdAt) }}</span>
          <span class="history-info">{{ record.usedIngredients?.slice(0, 5).join('、') }}</span>
        </div>
        <div v-if="expandedHistory === record.id" class="recipe-content-text" style="margin-top: 10px;">
          {{ record.content }}
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { getIngredients, streamRecipeRecommend, getRecipeHistory } from '../api/index.js'
import { calcRemainingDays, getExpiryStatus, formatDate } from '../utils/date.js'
import { Clock3, ChevronUp, Sparkles, Timer, Gauge } from 'lucide-vue-next'

const ingredients = ref([])
const showOverview = ref(false)
const loading = ref(false)
const recipeContent = ref('')
const showHistory = ref(false)
const historyList = ref([])
const expandedHistory = ref(null)
const toast = ref('')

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

const difficulties = [
  { value: '简单', label: '简单' },
  { value: '中等', label: '中等' },
  { value: '复杂', label: '复杂' },
]

const form = reactive({
  preference: '',
  difficulty: '简单',
  servings: 2,
  extra: '',
})

onMounted(async () => {
  try {
    const list = await getIngredients()
    ingredients.value = list.map(item => ({
      ...item,
      _remainingDays: calcRemainingDays(item.expiryDate),
      _status: getExpiryStatus(calcRemainingDays(item.expiryDate), item.shelfLifeDays),
    }))
  } catch (e) {
    console.error('加载食材失败', e)
  }
})

const sortedIngredients = computed(() =>
  [...ingredients.value].sort((a, b) => a._remainingDays - b._remainingDays)
)

function formatDateStr(dateStr) {
  return formatDate(dateStr)
}

function showToast(msg) {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 2000)
}

async function handleGenerate() {
  if (!ingredients.value.length) {
    showToast('请先添加食材')
    return
  }
  loading.value = true
  recipeContent.value = ''

  try {
    await streamRecipeRecommend(
      {
        preference: form.preference,
        difficulty: form.difficulty,
        servings: form.servings,
        extra: form.extra,
      },
      (chunk) => {
        recipeContent.value += chunk
      }
    )
  } catch (e) {
    showToast(e.message || '生成失败')
  } finally {
    loading.value = false
  }
}

async function toggleHistory() {
  showHistory.value = !showHistory.value
  if (showHistory.value && !historyList.value.length) {
    try {
      historyList.value = await getRecipeHistory()
    } catch (e) {
      console.error('加载历史失败', e)
    }
  }
}
</script>

<style scoped>
/* 标题行 */
.recipe-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.history-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #F6F7F8;
  border: none;
  border-radius: 16px;
  height: 32px;
  padding: 0 12px;
  cursor: pointer;
  font-size: 12px;
  color: #6B7280;
  font-weight: 500;
}

/* 食材概览卡片 */
.overview-card {
  background: #F0FDF4;
  border-radius: 14px;
  padding: 14px;
  margin-bottom: 16px;
  cursor: pointer;
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.overview-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.collapse-arrow {
  display: flex;
  align-items: center;
  transition: transform 0.2s;
}

.collapse-arrow.open {
  transform: rotate(180deg);
}

.overview-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid rgba(34, 197, 94, 0.15);
}

.overview-empty {
  color: var(--color-text-secondary);
  font-size: 14px;
  padding: 4px 0;
}

.overview-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  height: 28px;
  border-radius: 14px;
  background: #FFFFFF;
  font-size: 12px;
  color: var(--color-text);
}

.overview-pill .pill-emoji {
  font-size: 12px;
  line-height: 1;
}

.overview-pill .pill-text {
  font-size: 12px;
}

/* 偏好设置 */
.prefs-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 16px;
}

.prefs-section .form-group {
  margin-bottom: 0;
}

.prefs-section .form-label {
  font-size: 13px;
  font-weight: 600;
}

.prefs-section .form-input,
.prefs-section .form-textarea {
  border-radius: 12px;
  background: #F6F7F8;
  height: 44px;
  min-height: 44px;
  padding: 0 14px;
  font-size: 14px;
}

.prefs-section .form-textarea {
  height: auto;
  min-height: 80px;
  padding: 10px 14px;
}

/* 难度选项 */
.difficulty-options {
  display: flex;
  gap: 8px;
}

.difficulty-btn {
  flex: 1;
  height: 40px;
  min-height: 40px;
  border: none;
  border-radius: 10px;
  background: #F6F7F8;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  color: #6B7280;
}

.difficulty-btn.active {
  background: #22C55E;
  color: #fff;
  font-weight: 600;
}

/* 步进器 */
.servings-control {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stepper-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.stepper-minus {
  background: #F6F7F8;
  color: #6B7280;
}

.stepper-plus {
  background: #22C55E;
  color: #FFFFFF;
}

.stepper-btn:active {
  opacity: 0.8;
}

.servings-num {
  font-size: 18px;
  font-weight: 700;
  min-width: 32px;
  text-align: center;
}

/* 生成按钮 */
.generate-btn {
  height: 50px;
  min-height: 50px;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 700;
  gap: 8px;
}

/* 加载卡片 */
.loading-card {
  text-align: center;
  padding: 32px;
  background: #F6F7F8;
  border-radius: 14px;
  margin-bottom: 12px;
}

.loading-text {
  margin-top: 12px;
  color: var(--color-text-secondary);
  font-size: 14px;
}

/* 菜谱结果 */
.recipe-result {
  margin-top: 16px;
}

.result-card {
  background: #F6F7F8;
  border-radius: 14px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recipe-dish-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.recipe-tags-row {
  display: flex;
  gap: 12px;
}

.recipe-meta-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #F0FDF4;
  border-radius: 13px;
  height: 26px;
  padding: 0 10px;
  font-size: 11px;
  color: #22C55E;
  font-weight: 500;
}

.recipe-section-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
}

.recipe-section-content {
  font-size: 13px;
  font-weight: 400;
  color: #6B7280;
  line-height: 1.5;
  white-space: pre-wrap;
}

/* 历史 */
.history-section {
  margin-top: 12px;
}

.history-empty {
  text-align: center;
  color: var(--color-text-secondary);
  padding: 20px;
  font-size: 14px;
}

.history-card {
  background: #F6F7F8;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}

.history-card:active {
  box-shadow: var(--shadow-card-hover);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-date {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.history-info {
  font-size: 13px;
  color: var(--color-text);
  max-width: 60%;
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-content-text {
  white-space: pre-wrap;
  line-height: 1.5;
  font-size: 13px;
  color: #6B7280;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
