let sequence = 0

export function createId(prefix = 'id') {
  sequence += 1
  const random = Math.random().toString(36).slice(2, 7)
  return `${prefix}-${Date.now().toString(36)}${sequence.toString(36)}${random}`
}
