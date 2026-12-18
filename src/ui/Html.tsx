// Renders question HTML from past papers safely: keeps only formatting + MathML tags, drops all attributes.
const OK = new Set(
  'b i u em strong sup sub br p span small math mi mo mn ms mtext msup msub msubsup mfrac mrow msqrt mroot mover munder mspace mtable mtr mtd'.split(' '),
)
import { fixText } from '../lib/text'
function clean(html: string) {
  const doc = new DOMParser().parseFromString(`<div>${fixText(html)}</div>`, 'text/html')
  const walk = (el: Element) => {
    for (const c of [...el.children]) {
      walk(c)
      const tag = c.tagName.toLowerCase()
      if (!OK.has(tag)) c.replaceWith(...c.childNodes)
      else for (const a of [...c.attributes]) if (a.name !== 'xmlns') c.removeAttribute(a.name)
    }
  }
  const root = doc.body.firstElementChild!
  walk(root)
  return root.innerHTML
}
const cache = new Map<string, string>()
export function Html({ html, as: Tag = 'div', className }: { html: string; as?: 'div' | 'span'; className?: string }) {
  let h = cache.get(html)
  if (h == null) cache.set(html, (h = clean(html)))
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: h }} />
}
export const plain = (html: string) => fixText(html).replace(/&lt;/g, '<').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
