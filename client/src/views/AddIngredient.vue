<template>
  <div class="page">
    <h1 class="page-title">食材录入</h1>

    <!-- 常用食材快捷选择 -->
    <div class="quick-section">
      <div class="quick-label">常用食材</div>
      <div class="scroll-x" style="gap: 8px;">
        <button
          v-for="item in commonList"
          :key="item.name"
          class="pill-tag"
          :class="{ 'pill-tag-active': form.name === item.name }"
          @click="fillFromCommon(item)"
        >
          <span class="pill-emoji">{{ getCategoryEmoji(item.category) }}</span>
          <span class="pill-name">{{ item.name }}</span>
        </button>
      </div>
    </div>

    <!-- 表单 -->
    <div class="form-area">
      <div class="form-group">
        <label class="form-label">食材名称</label>
        <input
          v-model="form.name"
          class="form-input"
          placeholder="请输入食材名称"
          maxlength="20"
        />
        <div v-if="errors.name" class="form-error">{{ errors.name }}</div>
      </div>

      <div class="form-group">
        <label class="form-label">食材分类</label>
        <div class="select-wrapper">
          <select v-model="form.category" class="form-select">
            <option value="">请选择分类</option>
            <option v-for="cat in categories" :key="cat.code" :value="cat.code">
              {{ cat.icon }} {{ cat.name }}
            </option>
          </select>
          <span class="select-arrow">
            <ChevronDown :size="16" color="#9CA3AF" />
          </span>
        </div>
        <div v-if="errors.category" class="form-error">{{ errors.category }}</div>
      </div>

      <div class="form-row">
        <div class="form-group form-col">
          <label class="form-label">数量</label>
          <input
            v-model.number="form.quantity"
            class="form-input"
            type="number"
            min="0.1"
            step="0.1"
            placeholder="数量"
          />
          <div v-if="errors.quantity" class="form-error">{{ errors.quantity }}</div>
        </div>
        <div class="form-group form-col">
          <label class="form-label">单位</label>
          <input v-model="form.unit" class="form-input" placeholder="如：个、斤、克" />
          <div v-if="errors.unit" class="form-error">{{ errors.unit }}</div>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">购买日期</label>
        <div class="date-wrapper">
          <input v-model="form.purchaseDate" class="form-input" type="date" :max="today" />
          <span class="date-icon">
            <Calendar :size="16" color="#9CA3AF" />
          </span>
        </div>
        <div v-if="errors.purchaseDate" class="form-error">{{ errors.purchaseDate }}</div>
      </div>

      <div class="form-group">
        <label class="form-label">保质期</label>
        <div class="shelf-input-wrapper">
          <input
            v-model.number="form.shelfLifeDays"
            class="form-input shelf-input"
            type="number"
            min="1"
            step="1"
            placeholder="天数"
          />
          <span class="shelf-suffix">天</span>
        </div>
        <div v-if="errors.shelfLifeDays" class="form-error">{{ errors.shelfLifeDays }}</div>
      </div>

      <button class="btn btn-primary btn-block submit-btn" :disabled="submitting" @click="handleSubmit">
        <CirclePlus :size="20" />
        <span>{{ submitting ? '添加中...' : '添加到食材库' }}</span>
      </button>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { addIngredient, getCategories, getCommonIngredients } from '../api/index.js'
import { ChevronDown, Calendar, CirclePlus } from 'lucide-vue-next'

const today = new Date().toISOString().split('T')[0]

const categories = ref([])
const commonList = ref([])
const submitting = ref(false)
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

const defaultForm = () => ({
  name: '',
  category: '',
  quantity: null,
  unit: '',
  purchaseDate: today,
  shelfLifeDays: null,
})

const form = reactive(defaultForm())
const errors = reactive({})

onMounted(async () => {
  try {
    const [cats, commons] = await Promise.all([getCategories(), getCommonIngredients()])
    categories.value = cats
    commonList.value = commons
  } catch (e) {
    console.error('加载数据失败', e)
  }
})

function fillFromCommon(item) {
  form.name = item.name || ''
  form.category = item.category || ''
  form.unit = item.unit || ''
  form.shelfLifeDays = item.defaultShelfLifeDays || item.shelfLifeDays || null
  form.purchaseDate = today
  form.quantity = null
  clearErrors()
}

function clearErrors() {
  Object.keys(errors).forEach(k => delete errors[k])
}

function validate() {
  clearErrors()
  let valid = true

  if (!form.name || !form.name.trim()) {
    errors.name = '请输入食材名称'
    valid = false
  } else if (form.name.length > 20) {
    errors.name = '名称不超过20个字符'
    valid = false
  }

  if (!form.category) {
    errors.category = '请选择分类'
    valid = false
  }

  if (!form.quantity || form.quantity <= 0) {
    errors.quantity = '数量必须大于0'
    valid = false
  }

  if (!form.unit || !form.unit.trim()) {
    errors.unit = '请输入单位'
    valid = false
  }

  if (!form.purchaseDate) {
    errors.purchaseDate = '请选择购买日期'
    valid = false
  } else if (form.purchaseDate > today) {
    errors.purchaseDate = '购买日期不能晚于今天'
    valid = false
  }

  if (!form.shelfLifeDays || form.shelfLifeDays <= 0 || !Number.isInteger(form.shelfLifeDays)) {
    errors.shelfLifeDays = '保质期必须是大于0的整数'
    valid = false
  }

  return valid
}

function showToast(msg) {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 2000)
}

async function handleSubmit() {
  if (!validate()) return
  submitting.value = true
  try {
    await addIngredient({
      name: form.name.trim(),
      category: form.category,
      quantity: form.quantity,
      unit: form.unit.trim(),
      purchaseDate: form.purchaseDate,
      shelfLifeDays: form.shelfLifeDays,
    })
    showToast('添加成功！')
    Object.assign(form, defaultForm())
    clearErrors()
  } catch (e) {
    showToast(e.message || '添加失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
/* 常用食材区 */
.quick-section {
  margin-bottom: 16px;
}

.quick-label {
  font-size: 14px;
  font-weight: 600;
  color: #6B7280;
  margin-bottom: 10px;
}

.pill-tag {
  flex-shrink: 0;
  padding: 0 14px;
  height: 36px;
  border-radius: 18px;
  border: none;
  background: #F0FDF4;
  color: var(--color-text);
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.pill-emoji {
  font-size: 14px;
  line-height: 1;
}

.pill-name {
  font-size: 13px;
  font-weight: 500;
}

.pill-tag:active,
.pill-tag-active {
  background: #22C55E;
  color: #fff;
}

/* 表单区 */
.form-area {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-area .form-group {
  margin-bottom: 0;
}

.form-row {
  display: flex;
  gap: 10px;
}

.form-col {
  flex: 1;
  min-width: 0;
}

/* 下拉选择框 */
.select-wrapper {
  position: relative;
}

.select-wrapper .form-select {
  padding-right: 40px;
}

.select-arrow {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  display: flex;
  align-items: center;
}

/* 日期输入 */
.date-wrapper {
  position: relative;
}

.date-icon {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  display: flex;
  align-items: center;
}

/* 保质期输入 */
.shelf-input-wrapper {
  position: relative;
}

.shelf-input {
  padding-right: 36px !important;
}

.shelf-suffix {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  color: var(--color-text-secondary);
  pointer-events: none;
}

/* 提交按钮 */
.submit-btn {
  margin-top: 8px;
  height: 52px;
  min-height: 52px;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 700;
  gap: 8px;
}
</style>
