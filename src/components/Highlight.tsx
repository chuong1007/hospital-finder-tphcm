import { highlightParts } from '../lib/text'

/** Tô sáng phần khớp bằng React (không dùng innerHTML → an toàn XSS). */
export function Highlight({ text, query }: { text: string; query: string }) {
  const parts = highlightParts(text, query)
  return (
    <>
      {parts.map((p, i) => (p.match ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
    </>
  )
}
