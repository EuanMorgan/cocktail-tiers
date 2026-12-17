export const PALETTE = [
  '#e0a45a',
  '#d46a4c',
  '#9c3d4a',
  '#6e9a78',
  '#8a8048',
  '#3e8c86',
  '#5d7594',
  '#8a5a86',
] as const;

export const EMOJIS = [
  { emoji: '🍋', label: 'Lemon' },
  { emoji: '🍊', label: 'Orange' },
  { emoji: '🍒', label: 'Cherry' },
  { emoji: '🍑', label: 'Peach' },
  { emoji: '🍓', label: 'Strawberry' },
  { emoji: '🫐', label: 'Blueberry' },
  { emoji: '🍍', label: 'Pineapple' },
  { emoji: '🥝', label: 'Kiwi' },
  { emoji: '🍸', label: 'Martini' },
  { emoji: '🥃', label: 'Whisky' },
  { emoji: '🍹', label: 'Tropical' },
  { emoji: '☕', label: 'Coffee' },
  { emoji: '🌿', label: 'Basil' },
  { emoji: '🍯', label: 'Honey' },
  { emoji: '🌺', label: 'Hibiscus' },
  { emoji: '⭐', label: 'Star' },
] as const;

export function isPaletteColour(value: string): boolean {
  return (PALETTE as readonly string[]).includes(value);
}

export function isHouseEmoji(value: string): boolean {
  return EMOJIS.some((item) => item.emoji === value);
}
