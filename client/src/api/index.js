const BASE = '/api'

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `请求失败 (${res.status})`)
  }
  return res.json()
}

// 食材相关
export function getIngredients(category) {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  return request(`/ingredients${query}`)
}

export function addIngredient(data) {
  return request('/ingredients', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function consumeIngredient(id, quantity) {
  return request(`/ingredients/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  })
}

export function deleteIngredient(id) {
  return request(`/ingredients/${id}`, {
    method: 'DELETE',
  })
}

// 分类
export function getCategories() {
  return request('/categories')
}

// 常用食材
export function getCommonIngredients() {
  return request('/common-ingredients')
}

// 菜谱推荐 — SSE 流式
export async function streamRecipeRecommend(params, onChunk) {
  const res = await fetch(`${BASE}/recipe/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `请求失败 (${res.status})`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() // 保留不完整的行

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || !trimmed.startsWith('data: ')) continue
      const payload = trimmed.slice(6)
      if (payload === '[DONE]') return
      try {
        const data = JSON.parse(payload)
        if (data.error) throw new Error(data.error)
        if (data.text) onChunk(data.text)
      } catch (e) {
        if (e.message && !e.message.startsWith('Unexpected')) throw e
      }
    }
  }
}

// 菜谱历史
export function getRecipeHistory() {
  return request('/recipe/history')
}
