'use client'

import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'

const VIEW = 280
const OUT = 256

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function coverScale(w: number, h: number, box: number) {
  return Math.max(box / w, box / h)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read that photo'))
    img.src = src
  })
}

function exportJpeg(img: HTMLImageElement, zoom: number, offsetX: number, offsetY: number): string {
  const viewScale = OUT / VIEW
  const canvas = document.createElement('canvas')
  canvas.width = OUT
  canvas.height = OUT
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#1a1d26'
  ctx.fillRect(0, 0, OUT, OUT)
  ctx.save()
  ctx.beginPath()
  ctx.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2)
  ctx.clip()
  const scale = coverScale(img.naturalWidth, img.naturalHeight, OUT) * zoom
  const drawW = img.naturalWidth * scale
  const drawH = img.naturalHeight * scale
  ctx.drawImage(
    img,
    (OUT - drawW) / 2 + offsetX * viewScale,
    (OUT - drawH) / 2 + offsetY * viewScale,
    drawW,
    drawH,
  )
  ctx.restore()
  return canvas.toDataURL('image/jpeg', 0.84)
}

export function AvatarCropModal({
  file,
  onCancel,
  onApply,
}: {
  file: File
  onCancel: () => void
  onApply: (dataUrl: string) => void
}) {
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    let alive = true
    const reader = new FileReader()
    reader.onload = () => {
      if (!alive) return
      const data = String(reader.result || '')
      if (!data) {
        setLoadError('Could not read that photo.')
        return
      }
      setSrc(data)
    }
    reader.onerror = () => {
      if (alive) setLoadError('Could not read that photo.')
    }
    reader.readAsDataURL(file)
    return () => {
      alive = false
    }
  }, [file])

  const clampOffset = (x: number, y: number, nextZoom = zoom) => {
    if (!size.w || !size.h) return { x, y }
    const scale = coverScale(size.w, size.h, VIEW) * nextZoom
    const maxX = Math.max(0, (size.w * scale - VIEW) / 2)
    const maxY = Math.max(0, (size.h * scale - VIEW) / 2)
    return { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    setOffset(clampOffset(drag.ox + (e.clientX - drag.x), drag.oy + (e.clientY - drag.y)))
  }

  const changeZoom = (next: number) => {
    const z = clamp(next, 1, 3)
    setZoom(z)
    setOffset(o => clampOffset(o.x, o.y, z))
  }

  const apply = async () => {
    if (!src || busy) return
    setBusy(true)
    try {
      const img = await loadImage(src)
      const dataUrl = exportJpeg(img, zoom, offset.x, offset.y)
      if (dataUrl) onApply(dataUrl)
    } catch {
      setLoadError('Could not crop that photo. Try another image.')
    } finally {
      setBusy(false)
    }
  }

  const scale = size.w && size.h ? coverScale(size.w, size.h, VIEW) * zoom : 1
  const drawW = size.w * scale
  const drawH = size.h * scale

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#1a1714]/40" onClick={onCancel} />
      <div
        role="dialog"
        aria-labelledby="avatar-crop-title"
        className="relative z-10 w-full max-w-[420px] rounded-2xl border border-[var(--orgos-border)] bg-[var(--orgos-surface)] p-5 shadow-soft-lg"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 id="avatar-crop-title" className="font-heading text-[22px] leading-tight text-[var(--orgos-text)]">
              Adjust profile photo
            </h2>
            <p className="mt-1 text-[12.5px] text-[var(--orgos-text-muted)]">
              Drag to reposition your face in the circle.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--orgos-text-muted)] hover:bg-[var(--orgos-surface-subtle)]"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex justify-center py-2">
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => { dragRef.current = null }}
            onPointerCancel={() => { dragRef.current = null }}
            className="relative cursor-grab overflow-hidden rounded-full bg-[var(--orgos-surface-subtle)] touch-none active:cursor-grabbing"
            style={{ width: VIEW, height: VIEW }}
          >
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element -- local crop preview
              <img
                src={src}
                alt=""
                draggable={false}
                onLoad={e => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                className="absolute max-w-none select-none"
                style={{
                  width: drawW || '100%',
                  height: drawH || '100%',
                  left: (VIEW - (drawW || VIEW)) / 2 + offset.x,
                  top: (VIEW - (drawH || VIEW)) / 2 + offset.y,
                }}
              />
            ) : (
              <p className="flex h-full items-center justify-center text-[12px] text-[var(--orgos-text-muted)]">
                {loadError || 'Opening photo…'}
              </p>
            )}
          </div>
        </div>

        {loadError && <p className="mt-2 text-center text-[12px] text-red-500">{loadError}</p>}

        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => changeZoom(zoom - 0.15)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--orgos-border)] text-[var(--orgos-text-secondary)] hover:bg-[var(--orgos-surface-subtle)]"
            aria-label="Zoom out"
          >
            <Minus size={14} />
          </button>
          <span className="w-12 text-center text-[12px] tabular-nums text-[var(--orgos-text-muted)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => changeZoom(zoom + 0.15)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--orgos-border)] text-[var(--orgos-text-secondary)] hover:bg-[var(--orgos-surface-subtle)]"
            aria-label="Zoom in"
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-xl px-4 text-[13px] font-medium text-[var(--orgos-text-secondary)] hover:bg-[var(--orgos-surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void apply()}
            disabled={!src || busy}
            className="h-10 rounded-xl bg-[var(--orgos-text)] px-4 text-[13px] font-semibold text-[var(--orgos-surface)] disabled:opacity-50"
          >
            {busy ? 'Applying…' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  )
}
