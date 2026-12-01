// Hero "mahasiswa mengadu" untuk Suara Informatika. Vanilla JS, tanpa dependensi.
const DATA = [
  { tag: 'Jurusan', k: 'a', text: 'Jadwal kuliah bentrok lagi', rtag: 'Diproses', rk: 'a', reply: 'Kami teruskan ke pihak jurusan' },
  { tag: 'Himpunan', k: 'b', text: 'Info kegiatan telat diumumkan', rtag: 'Dibahas', rk: 'b', reply: 'Masuk agenda rapat himpunan' },
  { tag: 'Pribadi', k: 'c', text: 'Lagi butuh teman cerita', rtag: 'Didengar', rk: 'c', reply: 'Kamu tidak sendirian' },
  { tag: 'Jurusan', k: 'a', text: 'AC ruang lab sering mati', rtag: 'Selesai', rk: 'b', reply: 'Perbaikan sudah dijadwalkan' },
]
const SHIRTS = ['#171717', '#20372d', '#525252', '#d7e674', '#ffffff', '#b3b3b3']
const HAIRS = ['#171717', '#303030', '#20372d', '#525252']
const GREEN = '#20372d'
const LIME = '#d7e674'

const CSS = `
.chv{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
.chv canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.chv .bc{position:absolute;z-index:4;left:50%;top:22px;width:54px;height:54px;margin-left:-27px;border-radius:15px;overflow:hidden;background:#20372d;box-shadow:0 0 0 5px rgba(255,255,255,.75),0 14px 28px -10px rgba(32,55,45,.65)}
.chv .bc img{display:block;width:100%;height:100%;object-fit:cover}
.chv .crowd{position:absolute;left:0;right:0;bottom:0;height:60%}
.chv .pw{position:absolute;left:0;top:0;will-change:transform;transform-origin:50% 90%}
.chv .hp,.chv .hp img{display:block;width:100%;height:100%}
.chv .hp img{transition:filter .4s,transform .4s cubic-bezier(.3,1.6,.5,1)}
.chv .tip{position:absolute;z-index:5;left:0;top:0;pointer-events:none;will-change:transform}
.chv .cen{transform:translate(-50%,-100%);width:max-content}
.chv .tb{position:relative;display:flex;align-items:center;gap:8px;height:34px;padding:0 12px 0 6px;border-radius:12px;background:#fff;border:1px solid rgba(23,23,23,.08);box-shadow:0 16px 34px -14px rgba(23,23,23,.45);font:600 12.5px Arial,sans-serif;color:#171717;white-space:nowrap;transform:scale(0);transform-origin:50% 100%}
.chv .tb::after{content:"";position:absolute;left:50%;bottom:-5px;width:9px;height:9px;margin-left:-5px;background:#fff;border-right:1px solid rgba(23,23,23,.08);border-bottom:1px solid rgba(23,23,23,.08);transform:rotate(45deg)}
.chv .tg{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:6px;font-size:11.5px;font-weight:700}
.chv .tg.a{background:#e8efe0;color:#20372d}.chv .tg.b{background:#d7e674;color:#20372d}.chv .tg.c{background:#20372d;color:#d7e674}`

let injected = false
function injectCss() {
  if (injected) return
  injected = true
  if ('adoptedStyleSheets' in document) {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(CSS)
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  } else {
    const style = document.createElement('style')
    style.textContent = CSS
    document.head.append(style)
  }
}

function peep(shirt, hair, style) {
  const ink = '#171717'
  const st = `stroke="${ink}" stroke-width="2.5"`
  const back = style === 2 ? `<rect x="24" y="36" width="52" height="64" rx="24" fill="${hair}" ${st}/>`
    : style === 4 ? `<path d="M18 62c0-34 14-48 32-48s32 14 32 48v34H18z" fill="${hair}" ${st}/>`
      : style === 1 ? `<circle cx="50" cy="24" r="11" fill="${hair}" ${st}/>` : ''
  const front = style === 3 ? [[32, 38, 10], [44, 28, 11], [58, 28, 11], [69, 38, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hair}" ${st}/>`).join('')
    : style === 4 ? '' : `<path d="M26 50c0-24 11-31 24-31s24 7 24 31c-6-10-14-13-24-13s-18 3-24 13z" fill="${hair}" ${st} stroke-linejoin="round"/>`
  const r = style === 4 ? 20 : 24
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 260"><path d="M8 260V135c0-34 14-50 42-50s42 16 42 50v125z" fill="${shirt}" ${st}/>${back}<circle cx="50" cy="54" r="${r}" fill="#fff" ${st}/>${front}<circle cx="41" cy="56" r="2.4" fill="${ink}"/><circle cx="59" cy="56" r="2.4" fill="${ink}"/><path d="M43 67q7 6 14 0" fill="none" ${st} stroke-linecap="round"/></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export function mountCrowdHero(host, { data = DATA, logo = '/icon-web.jpg' } = {}) {
  injectCss()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const root = document.createElement('div')
  root.className = 'chv'
  root.innerHTML = '<canvas></canvas><div class="bc"><img alt=""></div><div class="crowd"></div>'
  host.replaceChildren(root)
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2)
  const bc = root.querySelector('.bc'), crowd = root.querySelector('.crowd')
  bc.querySelector('img').src = logo
  const PEEPS = Array.from({ length: 15 }, (_, i) => peep(SHIRTS[i % 6], HAIRS[i % 4], i % 5))
  let W = 0, H = 0, CH = 0, CT = 0
  const size = () => { W = host.clientWidth; H = host.clientHeight; CH = H * 0.6; CT = H - CH; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0) }
  size()
  const ro = new ResizeObserver(size)
  ro.observe(host)

  const fade = (p) => `grayscale(1) opacity(${(0.4 + 0.35 * p.d).toFixed(2)}) blur(${((1 - p.d) * 1.1).toFixed(2)}px)`
  const place = (p, anywhere) => {
    p.d = Math.random(); p.w = 62 + 52 * p.d; p.h = p.w * 2.6; p.top = CH * (0.18 + 0.42 * p.d) - p.w * 0.54
    p.dir = Math.random() < 0.5 ? 1 : -1; p.sp = 14 + Math.random() * 22
    p.x = anywhere ? Math.random() * (W + 120) - 60 : p.dir > 0 ? -70 : W + 70
    p.state = 'walk'; p.v = 1; p.ph = Math.random() * 6.28; p.bob = 0
    p.el.style.width = `${p.w}px`; p.el.style.height = `${p.h}px`; p.el.style.zIndex = String((p.d * 100) | 0)
    p.img.src = PEEPS[(Math.random() * PEEPS.length) | 0]; p.img.style.filter = fade(p); p.img.style.transform = `scaleX(${p.dir})`
  }
  const P = []
  const count = Math.max(14, Math.min(40, Math.round(W / 55)))
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div'); el.className = 'pw'
    el.innerHTML = '<div class="hp"><img alt="" draggable="false"></div>'
    crowd.append(el)
    const p = { el, hp: el.firstChild, img: el.querySelector('img') }
    place(p, true); P.push(p)
  }

  const S = [0, 1].map(() => {
    const tip = document.createElement('div'); tip.className = 'tip'
    tip.innerHTML = '<div class="cen"><div class="tb"></div></div>'
    root.append(tip)
    return { tip, box: tip.querySelector('.tb'), p: null }
  })
  const pop = (el, on) => el.animate(
    on ? [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }] : [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }],
    { duration: on ? 320 : 180, easing: on ? 'cubic-bezier(.3,1.6,.5,1)' : 'ease-in', fill: 'forwards' })
  const fill = (box, tag, k, text) => {
    const chip = document.createElement('span'); chip.className = `tg ${k}`; chip.textContent = tag
    box.replaceChildren(chip, document.createTextNode(text))
  }
  const flip = (s, d) => {
    const out = s.box.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }], { duration: 140, easing: 'ease-in', fill: 'forwards' })
    out.onfinish = () => { fill(s.box, d.rtag, d.rk, d.reply); s.box.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'rotateX(0deg)' }], { duration: 320, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' }) }
  }
  const hop = (p) => p.hp.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-22px) scale(1.05)' }, { transform: 'translateY(0)' }], { duration: 600, easing: 'ease-out' })
  const bump = () => bc.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 440 })

  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)
  const head = (p) => [p.x, CT + p.top + p.w * 0.54 + p.bob]
  let di = 0, nextAt = 0.6
  const start = (now) => {
    const s = S.find((x) => !x.p)
    const act = S.filter((x) => x.p).map((x) => x.p.x)
    const c = P.filter((p) => p.state === 'walk' && p.d > 0.25 && p.x > W * 0.25 && p.x < W * 0.75 && act.every((a) => Math.abs(a - p.x) > 170))
    if (!s || !c.length) { nextAt = now + 0.4; return }
    const p = c[(Math.random() * c.length) | 0]
    s.p = p; s.d = data[di++ % data.length]; s.t0 = now; s.st = 0; nextAt = now + 2.6
    p.state = 'locked'; p.el.style.zIndex = '200'; p.img.style.filter = 'none'; p.img.style.transform = `scaleX(${p.dir}) scale(1.06)`
  }

  const envelope = (x, y, rot) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.shadowColor = 'rgba(32,55,45,.5)'; g.shadowBlur = 12
    g.fillStyle = '#fff'; g.strokeStyle = GREEN; g.lineWidth = 2; g.lineJoin = 'round'
    g.beginPath(); g.roundRect(-14, -10, 28, 20, 4); g.fill(); g.shadowBlur = 0; g.stroke()
    g.beginPath(); g.moveTo(-11, -7); g.lineTo(0, 2); g.lineTo(11, -7); g.stroke(); g.restore()
  }
  const draw = (s, a, now, hx, hy) => {
    const bx = W / 2, by = 49, p = s.p
    const cx = (hx + bx) / 2 + (hx - bx) * 0.3, cy = (hy + by) / 2 - 50
    const B = (u) => { const v = 1 - u; return [v * v * hx + 2 * v * u * cx + u * u * bx, v * v * hy + 2 * v * u * cy + u * u * by] }
    const seg = (u0, u1, n) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = B(u0 + ((u1 - u0) * i) / n); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]) } g.stroke() }
    g.lineCap = 'round'; g.strokeStyle = GREEN
    if (a < 1.6) { const R = p.w * 0.36, k = Math.min(1, a / 0.5); g.save(); g.translate(hx, hy); g.rotate(now * 1.2); g.globalAlpha = 0.9 * k; g.lineWidth = 2; g.setLineDash([R * 0.5, R * 0.28]); g.beginPath(); g.arc(0, 0, R * (1.8 - 0.8 * k), 0, 6.2832); g.stroke(); g.restore() }
    if (a > 0.9 && a < 4.2) { g.save(); g.lineWidth = 1.2; g.globalAlpha = 0.5; g.setLineDash([3, 6]); g.lineDashOffset = -now * 24; seg(0, 1, 28); g.restore() }
    if (a >= 1.6 && a < 2.4) {
      const u = ease((a - 1.6) / 0.8); g.save(); g.shadowColor = 'rgba(215,230,116,.9)'; g.shadowBlur = 12
      for (let i = 0; i < 12; i++) { const u1 = u - (0.4 * i) / 12, u0 = u - (0.4 * (i + 1)) / 12; if (u1 <= 0) break; const f = 1 - i / 12; g.globalAlpha = f * 0.9; g.lineWidth = 5 * f + 1; seg(Math.max(0, u0), u1, 3) }
      g.restore(); const q = B(u), q2 = B(Math.min(1, u + 0.02)); envelope(q[0], q[1], Math.atan2(q2[1] - q[1], q2[0] - q[0]) * 0.4)
    }
    if (a >= 2.4 && a < 3.0) { const k = (a - 2.4) / 0.6; g.save(); g.globalAlpha = 1 - k; g.lineWidth = 2.5; g.beginPath(); g.arc(bx, by, 30 + k * 26, 0, 6.2832); g.stroke(); g.restore() }
    if (a >= 3.3 && a < 4.0) {
      const u = 1 - ease((a - 3.3) / 0.7), q = B(u); g.save(); g.shadowColor = 'rgba(32,55,45,.6)'; g.shadowBlur = 10
      g.fillStyle = LIME; g.strokeStyle = GREEN; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 6, 0, 6.2832); g.fill(); g.stroke(); g.restore()
    }
  }

  const tick = (now, dt) => {
    for (const p of P) {
      const tv = p.state === 'walk' ? 1 : p.state === 'locked' ? 0.4 : 0
      p.v += (tv - p.v) * Math.min(1, dt * 5); p.x += p.dir * p.sp * p.v * dt
      if (p.state === 'walk' && (p.x > W + 80 || p.x < -80)) place(p, false)
      const s = Math.sin(now * Math.PI * (1.4 + p.sp * 0.03) + p.ph)
      p.bob = -Math.abs(s) * (1.5 + 2 * p.d) * p.v
      p.el.style.transform = `translate3d(${(p.x - p.w / 2).toFixed(1)}px,${(p.top + p.bob).toFixed(1)}px,0) rotate(${(s * 0.7 * p.v).toFixed(2)}deg)`
    }
    if (now >= nextAt) start(now)
    g.clearRect(0, 0, W, H)
    for (const s of S) {
      if (!s.p) continue
      const a = now - s.t0, p = s.p, d = s.d
      if (s.st < 1 && a >= 0.3) { s.st = 1; fill(s.box, d.tag, d.k, d.text); pop(s.box, true) }
      if (s.st < 2 && a >= 2.4) { s.st = 2; bump() }
      if (s.st < 3 && a >= 3.0) { s.st = 3; p.state = 'read'; p.img.style.filter = 'drop-shadow(0 0 12px rgba(215,230,116,.95))'; hop(p); flip(s, d) }
      if (s.st < 4 && a >= 5.2) { s.st = 4; pop(s.box, false); p.state = 'walk'; p.el.style.zIndex = String((p.d * 100) | 0); p.img.style.transform = `scaleX(${p.dir})`; p.img.style.filter = fade(p) }
      if (a >= 5.6) { s.p = null; s.tip.style.transform = 'translate(-999px,-999px)'; continue }
      const [hx, hy] = head(p), tx = Math.min(W - 110, Math.max(110, hx))
      s.tip.style.transform = `translate(${tx.toFixed(1)}px,${(hy - p.w * 0.5 - 8).toFixed(1)}px)`
      draw(s, a, now, hx, hy)
    }
  }

  let raf = 0
  if (reduced) { for (let i = 0; i < 90; i++) tick(i / 60, 1 / 60) } else {
    let last = performance.now(), now = 0
    const loop = (ms) => { const dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)); last = ms; now += dt; tick(now, dt); raf = requestAnimationFrame(loop) }
    loop(last)
  }
  return () => { cancelAnimationFrame(raf); ro.disconnect(); root.remove() }
}
