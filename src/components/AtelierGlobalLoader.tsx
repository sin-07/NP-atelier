"use client"

import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { NpMonogramSvg } from './BrandTypography'
import { useMarketplace } from '../context/MarketplaceContext'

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
  onComplete?: () => void
}

const DEFAULT_TITLES: Record<AtelierLoaderMode, { title: string; subtitle: string }> = {
  signin: {
    title: 'Signing in',
    subtitle: 'Loading your NP Atelier account...',
  },
  signout: {
    title: 'Signing out',
    subtitle: 'Closing your session...',
  },
  page_switch: {
    title: 'NP Atelier',
    subtitle: 'Loading...',
  },
  admin_signin: {
    title: 'Admin Console',
    subtitle: 'Verifying credentials...',
  },
  admin_signout: {
    title: 'Admin Console',
    subtitle: 'Signing out...',
  },
  custom: {
    title: 'NP Atelier',
    subtitle: 'Please wait...',
  },
}

export default function AtelierGlobalLoader({
  mode = 'page_switch',
  title,
  subtitle,
  durationMs = 650,
  onComplete,
}: AtelierGlobalLoaderProps) {
  const { isAquaticTheme } = useMarketplace()

  const onCompleteRef = useRef(onComplete)
  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const config = DEFAULT_TITLES[mode] || DEFAULT_TITLES.page_switch
  const displayTitle = title || config.title
  const displaySubtitle = subtitle || config.subtitle

  useEffect(() => {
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
  }, [durationMs])

  return (
    <motion.div
      key={`atelier-global-loader-${mode}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className={`fixed inset-0 z-[999999] flex flex-col items-center justify-center p-6 select-none backdrop-blur-sm ${
        isAquaticTheme
          ? 'bg-[#F0F7FC]/95 text-[#0A2540]'
          : 'bg-[#FAF7F2]/95 text-[#141210]'
      }`}
    >
      <div className="w-full max-w-xs flex flex-col items-center text-center space-y-5">
        {/* Clean Brand Monogram */}
        <NpMonogramSvg
          className={`h-8 w-auto ${
            isAquaticTheme ? 'text-[#0A2540]' : 'text-[#141210]'
          }`}
        />

        {/* Minimal Thin Progress Line */}
        <div
          className={`h-[2px] w-full overflow-hidden rounded-full ${
            isAquaticTheme ? 'bg-sky-200' : 'bg-[#8C6D46]/20'
          }`}
        >
          <motion.div
            className={`h-full rounded-full ${
              isAquaticTheme ? 'bg-[#0369A1]' : 'bg-[#8C6834]'
            }`}
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: durationMs / 1000, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>

        {/* Minimal Spinner + Concise Label */}
        <div className="flex items-center gap-2.5">
          <span
            className={`h-4 w-4 rounded-full border-2 animate-spin ${
              isAquaticTheme
                ? 'border-sky-200 border-t-[#0369A1]'
                : 'border-[#8C6D46]/25 border-t-[#8C6834]'
            }`}
          />
          <div className="text-left">
            <p className="text-xs font-semibold tracking-tight leading-none">
              {displayTitle}
            </p>
            {displaySubtitle && (
              <p
                className={`mt-1 text-[11px] leading-none ${
                  isAquaticTheme ? 'text-[#2C5270]' : 'text-[#5C4D3C]'
                }`}
              >
                {displaySubtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
