/**
 * 计算剩余天数
 * @param {string} expiryDate - 过期日期 YYYY-MM-DD
 * @returns {number} 剩余天数（可为负数）
 */
export function calcRemainingDays(expiryDate) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const expiry = new Date(expiryDate)
  expiry.setHours(0, 0, 0, 0)
  return Math.floor((expiry - today) / (1000 * 60 * 60 * 24))
}

/**
 * 获取过期状态
 * @param {number} remainingDays - 剩余天数
 * @param {number} shelfLifeDays - 保质期天数
 * @returns {'safe'|'warning'|'expired'}
 */
export function getExpiryStatus(remainingDays, shelfLifeDays) {
  if (remainingDays <= 0) return 'expired'
  const threshold = Math.ceil(shelfLifeDays * 0.3)
  if (remainingDays <= threshold) return 'warning'
  return 'safe'
}

/**
 * 获取状态对应颜色
 * @param {'safe'|'warning'|'expired'} status
 * @returns {string} 颜色值
 */
export function getStatusColor(status) {
  const map = {
    safe: '#52c41a',
    warning: '#faad14',
    expired: '#ff4d4f',
  }
  return map[status] || '#999'
}

/**
 * 格式化日期显示
 * @param {string} dateStr - ISO 日期字符串
 * @returns {string} MM-DD 格式
 */
export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
