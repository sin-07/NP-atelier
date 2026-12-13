"use client"

import { useEffect, useRef } from 'react'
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

export default function AtelierGlobalLoader({
  mode = 'page_switch',
  title,
  subtitle,
  durationMs = 650,
  persistent = false,
  onComplete,
}: AtelierGlobalLoaderProps) {
  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const statusText = subtitle || title || DEFAULT_LABELS[mode] || DEFAULT_LABELS.page_switch

  useEffect(() => {
    if (persistent) return

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const completeTimer = setTimeout(() => {
      document.body.style.overflow = originalOverflow
      onCompleteRef.current?.()
    }, durationMs)

    const hardSafetyTimer = setTimeout(() => {
      document.body.style.overflow = originalOverflow
      onCompleteRef.current?.()
    }, durationMs + 250)

    return () => {
      clearTimeout(completeTimer)
      clearTimeout(hardSafetyTimer)
      document.body.style.overflow = originalOverflow
    }
  }, [durationMs, persistent])

  return (
    <motion.div
      key={`atelier-global-loader-${mode}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="fixed inset-0 z-[999999] flex flex-col items-center justify-center bg-black p-6 select-none"
    >
      <div className="flex flex-col items-center text-center">
        <video
          src="/np-atelier-loader.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-label="NP Atelier Loading"
          className="h-48 w-48 sm:h-60 sm:w-60 object-contain pointer-events-none select-none"
        />
        {statusText && (
          <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[#D4AF78]/80">
            {statusText}
          </p>
        )}
      </div>
    </motion.div>
  )
}
