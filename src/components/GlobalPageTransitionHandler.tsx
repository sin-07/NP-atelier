"use client"

import { useEffect, useRef, useCallback } from 'react'
import { usePathname } from 'next/navigation'
import { useMarketplace } from '../context/MarketplaceContext'
import AtelierGlobalLoader from './AtelierGlobalLoader'
import { AnimatePresence } from 'framer-motion'

export default function GlobalPageTransitionHandler() {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)

  const { globalLoader, triggerGlobalLoader, hideGlobalLoader } = useMarketplace()
  const didRunInitialRef = useRef(false)

  // Show translucent loader briefly over the mounted website on initial page load
  useEffect(() => {
    if (didRunInitialRef.current) return
    didRunInitialRef.current = true
    triggerGlobalLoader({
      mode: 'page_switch',
      subtitle: 'NP Atelier',
      durationMs: 1800,
    })
  }, [triggerGlobalLoader])

  // Immediately dismiss any active global loader when route/pathname changes
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname
      if (globalLoader?.isOpen) {
        hideGlobalLoader()
      }
      if (typeof document !== 'undefined') {
        document.body.style.overflow = ''
      }
    }
  }, [pathname, globalLoader?.isOpen, hideGlobalLoader])

  // Safety fallback: never let a global loader hang on screen
  useEffect(() => {
    if (!globalLoader?.isOpen) {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = ''
      }
      return
    }

    const maxWait = Math.max(2150, (globalLoader.durationMs || 1800) + 350)
    const safetyTimer = setTimeout(() => {
      if (globalLoader?.onComplete) {
        try {
          globalLoader.onComplete()
        } catch {}
      }
      hideGlobalLoader()
      if (typeof document !== 'undefined') {
        document.body.style.overflow = ''
      }
    }, maxWait)

    return () => clearTimeout(safetyTimer)
  }, [globalLoader, hideGlobalLoader])

  const handleComplete = useCallback(() => {
    if (globalLoader?.onComplete) {
      try {
        globalLoader.onComplete()
      } catch {}
    }
    hideGlobalLoader()
    if (typeof document !== 'undefined') {
      document.body.style.overflow = ''
    }
  }, [globalLoader, hideGlobalLoader])

  return (
    <AnimatePresence mode="wait">
      {globalLoader?.isOpen && (
        <AtelierGlobalLoader
          key="active-global-loader"
          mode={globalLoader.mode}
          title={globalLoader.title}
          subtitle={globalLoader.subtitle}
          durationMs={globalLoader.durationMs}
          onComplete={handleComplete}
        />
      )}
    </AnimatePresence>
  )
}
