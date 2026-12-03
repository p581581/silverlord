type Circle = { x: number, y: number, radius: number }
type Candidate = Circle & { score: number }

// Match the approved product photo: the rim spans 82% of the portrait's width.
const diameterFraction = 0.82
const directions = Array.from({ length: 64 }, (_, i) => {
  const angle = 2 * Math.PI * i / 64
  return { x: Math.cos(angle), y: Math.sin(angle) }
})

// Each strong edge votes along its normal. The outer rim's normals intersect at
// the centre, while lettering and straight lines in the background disperse.
function findCentres(gray: Uint8Array, w: number, h: number, minRadius: number, maxRadius: number) {
  const step = 3
  const cols = Math.ceil(w / step)
  const votes = new Uint32Array(cols * Math.ceil(h / step))
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x
      const gx = gray[i + 1] - gray[i - 1]
      const gy = gray[i + w] - gray[i - w]
      const strength = Math.hypot(gx, gy)
      if (strength < 16) continue
      const dx = gx / strength
      const dy = gy / strength
      for (let r = minRadius; r <= maxRadius; r += step) {
        for (const side of [-1, 1]) {
          const cx = x + side * r * dx
          const cy = y + side * r * dy
          if (cx >= minRadius && cy >= minRadius && cx < w - minRadius && cy < h - minRadius) {
            votes[Math.floor(cy / step) * cols + Math.floor(cx / step)]++
          }
        }
      }
    }
  }
  const peaks: { x: number, y: number }[] = []
  const suppression = Math.max(6, Math.min(w, h) * 0.04)
  for (let n = 0; n < 18; n++) {
    let best = 0
    for (let i = 1; i < votes.length; i++) if (votes[i] > votes[best]) best = i
    if (!votes[best]) break
    const bx = best % cols, by = Math.floor(best / cols)
    peaks.push({ x: bx * step + 1, y: by * step + 1 })
    const bins = Math.ceil(suppression / step)
    for (let row = Math.max(0, by - bins); row <= Math.min(by + bins, Math.ceil(h / step) - 1); row++) {
      votes.fill(0, row * cols + Math.max(0, bx - bins), row * cols + Math.min(cols, bx + bins + 1))
    }
  }
  return peaks
}

// Verify that contrast has the same polarity around the circumference. A
// corner, a partial arc or a few bright reflections should not move the crop.
function rimScore(gray: Uint8Array, w: number, h: number, x: number, y: number, r: number) {
  const spread = Math.max(1.7, Math.min(3, r * 0.035))
  let bright = 0, dark = 0, brightSectors = 0, darkSectors = 0
  for (let sector = 0; sector < 8; sector++) {
    let positive = 0, negative = 0
    for (let j = 0; j < 8; j++) {
      const d = directions[sector * 8 + j]
      const ox = Math.round(x + d.x * (r + spread)), oy = Math.round(y + d.y * (r + spread))
      if (ox < 0 || ox >= w || oy < 0 || oy >= h) continue
      const ix = Math.round(x + d.x * (r - spread)), iy = Math.round(y + d.y * (r - spread))
      const contrast = gray[iy * w + ix] - gray[oy * w + ox]
      const weight = Math.min(1, Math.max(0, (Math.abs(contrast) - 7) / 32))
      if (contrast > 0) positive += weight
      else negative += weight
    }
    bright += positive
    dark += negative
    if (positive >= 3.5) brightSectors++
    if (negative >= 3.5) darkSectors++
  }
  return Math.max(brightSectors >= 7 ? bright : 0, darkSectors >= 7 ? dark : 0) / directions.length
}

function median(values: number[]) {
  values.sort((a, b) => a - b)
  return (values[(values.length - 1) >> 1] + values[values.length >> 1]) / 2
}

// Follow the outer lip of an embossed rim. Opposite rays separate a centre
// offset from variations in diameter, including slight camera perspective.
function refineRim(gray: Uint8Array, w: number, h: number, circle: Circle): Circle {
  let { x, y, radius } = circle
  for (let pass = 0; pass < 2; pass++) {
    const span = Math.max(4, radius * 0.12)
    const radii = directions.map(d => {
      const sample = (r: number) => {
        const px = Math.round(x + r * d.x), py = Math.round(y + r * d.y)
        return px >= 0 && py >= 0 && px < w && py < h ? gray[py * w + px] : NaN
      }
      const edges: { r: number, strength: number }[] = []
      for (let r = Math.max(2, Math.floor(radius - span)); r <= radius + span; r++) {
        const strength = Math.abs(sample(r - 1) - sample(r + 1))
        if (strength >= 16) edges.push({ r, strength })
      }
      const peak = Math.max(0, ...edges.map(e => e.strength))
      return edges.reverse().find(e => e.strength >= peak * 0.7)?.r
    })
    const dx: number[] = [], dy: number[] = [], halfWidths: number[] = []
    for (let i = 0; i < directions.length / 2; i++) {
      const a = radii[i], b = radii[i + directions.length / 2]
      if (a === undefined || b === undefined) continue
      const d = directions[i]
      if (Math.abs(d.x) >= 0.92) {
        dx.push((a - b) / (2 * d.x))
        halfWidths.push((a + b) / 2)
      }
      if (Math.abs(d.y) >= 0.92) dy.push((a - b) / (2 * d.y))
    }
    if (dx.length < 3 || dy.length < 3) break
    x += median(dx)
    y += median(dy)
    radius = median(halfWidths)
  }
  return { x, y, radius }
}

function findCircle(gray: Uint8Array, w: number, h: number): Circle | null {
  const shortSide = Math.min(w, h)
  const minRadius = Math.max(8, Math.round(shortSide * 0.075))
  const maxRadius = Math.floor(shortSide / 2)
  const candidates: Candidate[] = []
  for (const centre of findCentres(gray, w, h, minRadius, maxRadius)) {
    let best: Candidate | undefined
    for (let y = centre.y - 2; y <= centre.y + 2; y += 2) {
      for (let x = centre.x - 2; x <= centre.x + 2; x += 2) {
        const limit = Math.min(maxRadius, x + 1, y + 1, w - x, h - y)
        for (let r = minRadius; r <= limit; r++) {
          const score = rimScore(gray, w, h, x, y, r)
          if (score >= 0.72 && (!best || score > best.score || (score === best.score && r > best.radius))) {
            best = { x, y, radius: r, score }
          }
        }
      }
    }
    if (best) candidates.push(best)
  }
  candidates.sort((a, b) => b.score - a.score || b.radius - a.radius)
  const best = candidates[0]
  if (!best) return null
  const ambiguous = candidates.some(c => c.score >= best.score - 0.09 &&
    Math.hypot(c.x - best.x, c.y - best.y) > Math.max(best.radius, c.radius))
  return ambiguous ? null : refineRim(gray, w, h, best)
}

export async function detectCoinCrop(src: string, aspect: number) {
  const photo = new Image()
  photo.crossOrigin = 'anonymous'
  photo.src = src
  await photo.decode()
  // Work in orientation-corrected photo coordinates, independent of the current crop.
  const scale = Math.min(1, 288 / Math.max(photo.naturalWidth, photo.naturalHeight))
  const sample = document.createElement('canvas')
  const w = sample.width = Math.max(1, Math.round(photo.naturalWidth * scale))
  const h = sample.height = Math.max(1, Math.round(photo.naturalHeight * scale))
  const ctx = sample.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, 0, 0, w, h)
  const { data } = ctx.getImageData(0, 0, w, h)
  const gray = new Uint8Array(w * h)
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (77 * data[i * 4] + 150 * data[i * 4 + 1] + 29 * data[i * 4 + 2]) >> 8
  }
  const coin = findCircle(gray, w, h)
  if (!coin) return null
  const width = 2 * coin.radius / (scale * diameterFraction)
  const height = width / aspect
  return { width, height, left: (coin.x + 0.5) * photo.naturalWidth / w - width / 2,
    top: (coin.y + 0.5) * photo.naturalHeight / h - height / 2 }
}
