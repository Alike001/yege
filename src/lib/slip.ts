// Draws the result slip as a picture, on the phone itself. Nothing is uploaded.
import type { TopicEst } from './engine'
import { label } from './subjects'

const INK = '#1b2440'
const PEN = '#c0141f'
const W = 1080
const H = 1350

export async function drawSlip(d: { name: string; total: number; target: number; path: TopicEst[]; days: number }): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const text = (s: string, x: number, y: number, size: number, color = INK, font = 'Georgia, serif', weight = 700, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${font}`
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y)
  }
  const sans = 'system-ui, sans-serif'
  g.fillStyle = '#f6f0e0'
  g.fillRect(0, 0, W, H)
  // exercise-book sheet
  g.fillStyle = INK
  g.fillRect(58, 58, W - 100, H - 100)
  g.fillStyle = '#fffdf6'
  g.fillRect(46, 46, W - 100, H - 100)
  g.strokeStyle = INK
  g.lineWidth = 4
  g.strokeRect(46, 46, W - 100, H - 100)
  g.strokeStyle = '#c9d6e6'
  g.lineWidth = 2
  for (let y = 560; y < 1130; y += 110) line(g, 48, y, W - 56, y)
  g.strokeStyle = PEN
  g.lineWidth = 3
  line(g, 130, 48, 130, H - 56)

  text('Yege', 170, 140, 56)
  text(d.days ? `${d.days} days to UTME 2027` : 'UTME 2027', W - 100, 136, 30, INK, sans, 500, 'right')
  text(fit(g, d.name ? `${d.name}’s likely JAMB score` : 'My likely JAMB score', 780, 38, sans), 170, 220, 38, INK, sans, 500)
  text(String(d.total), 190, 395, 170, PEN)
  g.font = '700 170px Georgia, serif'
  const w = g.measureText(String(d.total)).width
  text('/ 400', 190 + w + 24, 390, 54)
  // red pen ring, slightly open like a teacher's
  g.strokeStyle = PEN
  g.lineWidth = 8
  g.lineCap = 'round'
  g.beginPath()
  g.ellipse(190 + w / 2 + 85, 340, w / 2 + 150, 100, -0.05, 0.25, Math.PI * 2 + 0.1)
  g.stroke()

  text(`My path to ${d.target}`, 170, 525, 46)
  d.path.slice(0, 5).forEach((t, i) => {
    const y = 628 + i * 110
    text(`${i + 1}`, 190, y, 40, PEN, 'Georgia, serif', 700, 'center')
    text(fit(g, t.label, 560, 40, sans), 230, y - 8, 40, INK, sans, 700)
    text(label(t.subject), 230, y + 28, 27, '#4d5570', sans, 400)
    text(`+${Math.round(t.gain)}`, W - 110, y, 46, PEN, 'Georgia, serif', 700, 'right')
  })
  text('An estimate from past questions, not a JAMB result.', 170, 1185, 27, '#4d5570', sans, 400)
  text('Find yours free: yege.vercel.app', 170, 1245, 38, INK, sans, 700)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'))
}

function line(g: CanvasRenderingContext2D, a: number, b: number, c: number, d: number) {
  g.beginPath()
  g.moveTo(a, b)
  g.lineTo(c, d)
  g.stroke()
}
function fit(g: CanvasRenderingContext2D, s: string, max: number, size: number, font: string) {
  g.font = `700 ${size}px ${font}`
  if (g.measureText(s).width <= max) return s
  while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1)
  return s + '…'
}
