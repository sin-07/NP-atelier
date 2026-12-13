"use client"

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

export type AtelierLoaderMode =
  | 'signin'
  | 'signout'
  | 'page_switch'
  | 'admin_signin'
  | 'admin_signout'
  | 'custom'

export interface AtelierGlobalLoaderProps {
  mode?: AtelierLoaderMode
  title?: string
  subtitle?: string
  durationMs?: number
  persistent?: boolean
  immediate?: boolean
  onComplete?: () => void
}

const DEFAULT_LABELS: Record<AtelierLoaderMode, string> = {
  signin: 'Signing in...',
  signout: 'Signing out...',
  page_switch: 'Loading...',
  admin_signin: 'Opening Admin Console...',
  admin_signout: 'Signing out...',
  custom: 'Please wait...',
}

/**
 * Keys out the black studio background from the loader video frames using
 * edge-seeded flood fill + pure-black cutout + anti-aliased edge feathering,
 * leaving interior embroidery details untouched.
 */
function keyOutBlackBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const frame = ctx.getImageData(0, 0, w, h)
  const data = frame.data
  const total = w * h
  const visited = new Uint8Array(total)
  const stack = new Int32Array(total)
  let sp = 0

  const isBg = (idx: number) => {
    const p = idx * 4
    const maxC = Math.max(data[p], data[p + 1], data[p + 2])
    return maxC < 36
  }

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return
    const idx = y * w + x
    if (visited[idx]) return
    if (isBg(idx)) {
      visited[idx] = 1
      stack[sp++] = idx
    }
  }

  // Seed flood fill from all 4 outer borders
  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0)
    pushIfBg(x, h - 1)
  }
  for (let y = 1; y < h - 1; y++) {
    pushIfBg(0, y)
    pushIfBg(w - 1, y)
  }

  while (sp > 0) {
    const idx = stack[--sp]
    data[idx * 4 + 3] = 0
    const x = idx % w
    const y = (idx - x) / w
    pushIfBg(x + 1, y)
    pushIfBg(x - 1, y)
    pushIfBg(x, y + 1)
    pushIfBg(x, y - 1)
  }

  // Cut out any isolated near-pure-black pockets (e.g. scissor finger loops)
  for (let i = 0; i < total; i++) {
    if (visited[i]) continue
    const p = i * 4
    const maxC = Math.max(data[p], data[p + 1], data[p + 2])
    if (maxC < 16) {
      visited[i] = 1
      data[p + 3] = 0
    }
  }

  // Soft 1px feathering on boundary pixels to eliminate any dark fringe
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x
      if (visited[idx]) continue
      if (
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - w] ||
        visited[idx + w]
      ) {
        const p = idx * 4
        const maxC = Math.max(data[p], data[p + 1], data[p + 2])
        if (maxC < 78) {
          const t = Math.max(0, Math.min(1, (maxC - 20) / 58))
          data[p + 3] = Math.round(t * 255)
        }
      }
    }
  }

  ctx.putImageData(frame, 0, 0)
}

export default function AtelierGlobalLoader({
  mode = 'page_switch',
  title,
  subtitle,
  durationMs = 1800,
  persistent = false,
  immediate = false,
  onComplete,
}: AtelierGlobalLoaderProps) {
  const onCompleteRef = useRef(onComplete)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hasFrame, setHasFrame] = useState(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const statusText = subtitle || title || DEFAULT_LABELS[mode] || DEFAULT_LABELS.page_switch

  useEffect(() => {
    if (persistent) return

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let completeTimer: ReturnType<typeof setTimeout> | null = null
    if (hasFrame) {
      completeTimer = setTimeout(() => {
        document.body.style.overflow = originalOverflow
        onCompleteRef.current?.()
      }, durationMs)
    }

    // Fallback safety timer in case video fails to decode
    const hardSafetyTimer = setTimeout(() => {
      document.body.style.overflow = originalOverflow
      onCompleteRef.current?.()
    }, durationMs + 1200)

    return () => {
      if (completeTimer) clearTimeout(completeTimer)
      clearTimeout(hardSafetyTimer)
      document.body.style.overflow = originalOverflow
    }
  }, [durationMs, persistent, hasFrame])

  // Render keyed-out transparent frames onto canvas
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    let rafId = 0
    let active = true

    const drawOnce = () => {
      if (!active) return
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const maxSide = 320
        const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight))
        const w = Math.max(1, Math.round(video.videoWidth * scale))
        const h = Math.max(1, Math.round(video.videoHeight * scale))

        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }

        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(video, 0, 0, w, h)
        keyOutBlackBackground(ctx, w, h)
        setHasFrame(true)
      }
    }

    const renderFrame = () => {
      if (!active) return
      drawOnce()
      rafId = requestAnimationFrame(renderFrame)
    }

    video.addEventListener('loadeddata', drawOnce)
    video.addEventListener('canplay', drawOnce)
    video.play().catch(() => { })
    rafId = requestAnimationFrame(renderFrame)

    return () => {
      active = false
      video.removeEventListener('loadeddata', drawOnce)
      video.removeEventListener('canplay', drawOnce)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <motion.div
      key={`atelier-global-loader-${mode}`}
      initial={{ opacity: immediate ? 1 : 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 z-[999999] flex flex-col items-center justify-center bg-[#F5F0E8]/20 backdrop-blur-[2px] p-6 select-none"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative h-48 w-48 sm:h-60 sm:w-60 flex items-center justify-center">
          <video
            ref={videoRef}
            src="/np-atelier-loader.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-contain opacity-[0.005] pointer-events-none"
          />
          <canvas
            ref={canvasRef}
            aria-label="NP Atelier Loading"
            className={`relative h-full w-full object-contain pointer-events-none select-none transition-opacity duration-150 ${hasFrame ? 'opacity-100' : 'opacity-0'
              }`}
          />
        </div>
        {statusText && (
          <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#7A5B32]">
            {statusText}
          </p>
        )}
      </div>
    </motion.div>
  )
}
