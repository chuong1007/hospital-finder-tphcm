/** Chuẩn hóa tiếng Việt để so khớp: thường, bỏ dấu, đ→d, gộp khoảng trắng. */
export function norm(input: string): string {
  return String(input)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9/\- ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Chuẩn hóa mã cơ sở: "79048", "79-048", "79 048" → "79-048". */
export function normCode(input: string): string | null {
  const m = String(input).trim().match(/^(\d{2})[\s-]?(\d{3})$/)
  return m ? `${m[1]}-${m[2]}` : null
}

/** Tách văn bản thành các đoạn {text, match} để highlight mà không dùng innerHTML. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const tokens = norm(query)
    .split(' ')
    .filter((t) => t.length >= 2)
  if (!tokens.length) return [{ text, match: false }]
  // Chuẩn hóa từng ký tự để giữ nguyên độ dài (NFD tách dấu nên map thủ công).
  const folded = [...text].map((ch) => norm(ch).replace(/ /g, ' ') || ' ')
  const flat = folded.map((f) => f[0] ?? ' ').join('')
  const marks = new Array<boolean>(text.length).fill(false)
  const lower = flat.toLowerCase()
  for (const t of tokens) {
    let i = lower.indexOf(t)
    while (i !== -1) {
      for (let k = i; k < i + t.length && k < marks.length; k++) marks[k] = true
      i = lower.indexOf(t, i + 1)
    }
  }
  const parts: { text: string; match: boolean }[] = []
  let cur = ''
  let curMatch = marks[0] ?? false
  for (let k = 0; k < text.length; k++) {
    if (marks[k] !== curMatch) {
      parts.push({ text: cur, match: curMatch })
      cur = ''
      curMatch = marks[k]
    }
    cur += text[k]
  }
  if (cur) parts.push({ text: cur, match: curMatch })
  return parts
}
