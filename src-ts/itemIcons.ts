import classicItemIcons from './data/classic-item-icons-v96.json'

const iconMap = classicItemIcons as Record<string, string>

const charmIconVariants: Record<string, string[]> = {
  cm1: ['ch1', 'ch4', 'ch7'],
  cm2: ['ch2', 'ch5', 'ch8'],
  cm3: ['ch3', 'ch6', 'ch9'],
}

export function classicItemIcon(code: string, variableGfxId?: number | null): string | null {
  const normalizedCode = code.toLowerCase()
  const variants = charmIconVariants[normalizedCode]
  if (variants) {
    const variantIndex = Number.isInteger(variableGfxId) ? Number(variableGfxId) : 0
    const variant = variants[variantIndex] ?? variants[0]
    return variant ? `/item-icons/${variant}.png` : null
  }
  const icon = iconMap[normalizedCode]
  return icon ? `/item-icons/${icon}.png` : null
}
