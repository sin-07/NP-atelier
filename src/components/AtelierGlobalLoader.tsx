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
 * Keys out the black studio background from loader video frames using
 * edge-seeded flood fill with reusable typed arrays (zero per-frame GC).
 */
function keyOutBlackBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  visited: Uint8Array,
  stack: Int32Array
) {
  const frame = ctx.getImageData(0, 0, w, h)
  const data = frame.data
  const total = w * h
  visited.fill(0, 0, total)
  let sp = 0

  const isBg = (idx: number) => {
    const p = idx * 4
    return data[p] < 36 && data[p + 1] < 36 && data[p + 2] < 36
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

  for (let i = 0; i < total; i++) {
    if (visited[i]) continue
    const p = i * 4
    if (data[p] < 16 && data[p + 1] < 16 && data[p + 2] < 16) {
      visited[i] = 1
      data[p + 3] = 0
    }
  }

  for (let y = 1; y < h - 1; y++) {
    const rowOffset = y * w
    for (let x = 1; x < w - 1; x++) {
      const idx = rowOffset + x
      if (visited[idx]) continue
      if (
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - w] ||
        visited[idx + w]
      ) {
        const p = idx * 4
        const maxC = Math.max(data[p], data[p + 1], data[p + 2])
        if (maxC < 84) {
          const t = Math.max(0, Math.min(1, (maxC - 16) / 68))
          data[p + 3] = Math.round(Math.pow(t, 0.85) * 255)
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
  const didCompleteRef = useRef(false)
  const hasFrameRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hasFrame, setHasFrame] = useState(false)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const showLabel = mode !== 'page_switch' || Boolean(title)
  const statusText = showLabel ? subtitle || title || DEFAULT_LABELS[mode] : null

  useEffect(() => {
    if (persistent) return
    didCompleteRef.current = false

    const shouldLockScroll = mode !== 'page_switch'
    const originalOverflow = document.body.style.overflow
    if (shouldLockScroll) {
      document.body.style.overflow = 'hidden'
    }

    const finish = () => {
      if (didCompleteRef.current) return
      didCompleteRef.current = true
      if (shouldLockScroll) {
        document.body.style.overflow = originalOverflow
      }
      onCompleteRef.current?.()
    }

    let completeTimer: ReturnType<typeof setTimeout> | null = null
    if (hasFrame) {
      completeTimer = setTimeout(finish, durationMs)
    }

    const hardSafetyTimer = setTimeout(finish, durationMs + 1200)

    return () => {
      if (completeTimer) clearTimeout(completeTimer)
      clearTimeout(hardSafetyTimer)
      if (shouldLockScroll) {
        document.body.style.overflow = originalOverflow
      }
    }
  }, [durationMs, persistent, hasFrame, mode])

  // Render keyed-out transparent frames onto canvas (30fps cap, skip duplicate video frames, zero GC)
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    let rafId = 0
    let active = true
    let lastVideoTime = -1
    let lastDrawTs = 0
    let visitedBuf = new Uint8Array(0)
    let stackBuf = new Int32Array(0)

    const drawOnce = (force = false) => {
      if (!active) return
      if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
        const currentTime = video.currentTime
        if (!force && hasFrameRef.current && currentTime === lastVideoTime) {
          return
        }

        const now = performance.now()
        if (!force && hasFrameRef.current && now - lastDrawTs < 32) {
          return
        }

        lastVideoTime = currentTime
        lastDrawTs = now

        const maxSide = 260
        const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight))
        const w = Math.max(1, Math.round(video.videoWidth * scale))
        const h = Math.max(1, Math.round(video.videoHeight * scale))

        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }

        const needed = w * h
        if (visitedBuf.length < needed) {
          visitedBuf = new Uint8Array(needed)
          stackBuf = new Int32Array(needed)
        }

        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(video, 0, 0, w, h)
        keyOutBlackBackground(ctx, w, h, visitedBuf, stackBuf)

        if (!hasFrameRef.current) {
          hasFrameRef.current = true
          setHasFrame(true)
        }
      }
    }

    const renderFrame = () => {
      if (!active) return
      drawOnce(false)
      rafId = requestAnimationFrame(renderFrame)
    }

    const ensurePlaying = () => {
      if (!active) return
      if (video.paused && !video.ended) {
        video.play().catch(() => {})
      }
      drawOnce(true)
    }

    video.playbackRate = 1.15
    video.addEventListener('loadeddata', ensurePlaying)
    video.addEventListener('canplay', ensurePlaying)
    ensurePlaying()
    rafId = requestAnimationFrame(renderFrame)

    return () => {
      active = false
      video.removeEventListener('loadeddata', ensurePlaying)
      video.removeEventListener('canplay', ensurePlaying)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <motion.div
      key={`atelier-global-loader-${mode}`}
      initial={{ opacity: immediate ? 1 : 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`fixed inset-0 z-[999999] flex flex-col items-center justify-center p-6 select-none transition-opacity duration-200 ${
        hasFrame ? 'bg-[#FAF6EF]/30 backdrop-blur-[3px]' : 'bg-transparent'
      } ${mode === 'page_switch' ? 'pointer-events-none' : ''}`}
    >
      <div
        className={`flex flex-col items-center text-center transition-[opacity,transform] duration-200 ease-out ${
          hasFrame ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <motion.div
          animate={{ y: [0, -4, 0], scale: [1, 1.015, 1] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="relative h-28 w-28 sm:h-36 sm:w-36 flex items-center justify-center will-change-transform"
        >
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
            className="relative h-full w-full object-contain pointer-events-none select-none drop-shadow-[0_10px_18px_rgba(44,30,12,0.2)]"
          />
        </motion.div>
        <motion.div
          animate={{ scaleX: [1, 0.9, 1], opacity: [0.3, 0.18, 0.3] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="-mt-1 h-2.5 w-16 sm:w-20 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(58,42,20,0.34) 0%, rgba(58,42,20,0) 72%)',
          }}
        />
        {statusText && (
          <p className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7A5B32]/85">
            {statusText}
          </p>
        )}
      </div>
    </motion.div>
  )
}
