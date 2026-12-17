// Draws the shareable picture on the phone itself. Nothing is uploaded.
import type { TopicEst } from './engine'
import { ofHundred } from './crowd'
import { label } from './subjects'

const W = 1080
const H = 1350
const TAR = '#17181a'
const YELLOW = '#fbb80f'

export async function drawSlip(d: { name: string; total: number; target: number; path: TopicEst[]; days: number }): Promise<Blob> {
  await Promise.all([document.fonts.load('60px Danfo', 'Yege'), document.fonts.load('800 60px Onest', '0'), document.fonts.load('500 30px Onest', 'a')])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const text = (s: string, x: number, y: number, size: number, color = TAR, weight = 800, align: CanvasTextAlign = 'left', font = 'Onest') => {
    g.font = `${weight} ${size}px ${font}, system-ui, sans-serif`
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y)
  }
  g.fillStyle = '#a9dcf6'
  g.fillRect(0, 0, W, 700)
  g.fillStyle = TAR
  g.fillRect(0, 640, W, H - 640)

  text('Yege', 70, 130, 84, TAR, 400, 'left', 'Danfo')
  text(d.days ? `${d.days} days to UTME 2027` : 'UTME 2027', W - 70, 118, 32, TAR, 600, 'right')
  text(fit(g, d.name ? `${d.name} is on the road to ${d.target}` : `I am on the road to ${d.target}`, W - 140, 46), 70, 215, 46)
  text(ofHundred(d.total) >= 50 ? `Ahead of about ${ofHundred(d.total)} of every 100 candidates` : `${d.path.length} ${d.path.length === 1 ? 'topic' : 'topics'} to go`, 70, 265, 32, TAR, 500)
  await bus(g, 200, 335, 700, d.total, `JAMB ${d.target}`)

  text('My next stops', 70, 770, 40, '#fff')
  d.path.slice(0, 4).forEach((t, i) => {
    const y = 815 + i * 96
    g.fillStyle = '#fff'
    g.beginPath()
    g.roundRect(70, y, W - 140, 82, 12)
    g.fill()
    text(fit(g, t.label, 560, 36), 98, y + 53, 36)
    text(label(t.subject), W - 250, y + 52, 28, '#565b61', 500, 'right')
    text(`+${Math.round(t.gain)}`, W - 98, y + 54, 40, '#0b7a43', 800, 'right')
  })
  text('yege.vercel.app', 70, 1272, 46, YELLOW)
  text('An estimate from past questions, not a JAMB result.', 70, 1314, 26, '#c3c9ce', 400)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'))
}

/** The same bus as on screen: its shapes come from the page, and the words are painted on top in our own fonts. */
async function bus(g: CanvasRenderingContext2D, x: number, y: number, w: number, score: number, board: string) {
  const el = document.querySelector('.bus .danfo')?.cloneNode(true) as SVGSVGElement | undefined
  if (!el) return
  el.querySelectorAll('text').forEach((t) => t.remove())
  el.querySelectorAll('.wheel').forEach((t) => t.removeAttribute('style'))
  el.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  el.setAttribute('width', String(w))
  el.setAttribute('height', String(w / 2))
  const img = new Image()
  img.src = `data:image/svg+xml;utf8,${encodeURIComponent(el.outerHTML)}`
  await img.decode()
  g.drawImage(img, x, y, w, w / 2)
  const k = w / 400
  const put = (s: string, tx: number, ty: number, font: string, color: string, align: CanvasTextAlign) => {
    g.font = font
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x + tx * k, y + ty * k)
  }
  put('Yege', 36, 39, `400 ${31 * k}px Danfo`, TAR, 'left')
  put(board, 223, 35, `800 ${20 * k}px Onest`, YELLOW, 'center')
  put(String(score), 182, 144, `800 ${40 * k}px Onest`, TAR, 'center')
}

function fit(g: CanvasRenderingContext2D, s: string, max: number, size: number) {
  g.font = `800 ${size}px Onest, system-ui, sans-serif`
  if (g.measureText(s).width <= max) return s
  while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1)
  return s + '…'
}
