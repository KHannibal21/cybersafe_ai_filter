/**
 * Добавляет прозрачность к HEX-цвету.
 * @param hex - цвет в формате #RGB, #RRGGBB
 * @param alpha - прозрачность от 0 до 1
 * @returns строка в формате rgba(r, g, b, alpha)
 */
export const withAlpha = (hex: string, alpha: number): string => {
  'worklet';
  let c = hex.slice(1);
  if (c.length === 3) {
    c = c.split('').map((ch) => ch + ch).join('');
  }
  const num = parseInt(c, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};