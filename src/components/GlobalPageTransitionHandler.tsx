"use client"

import { useEffect, useRef, useCallback, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMarketplace } from '../context/MarketplaceContext'
import AtelierGlobalLoader from './AtelierGlobalLoader'
import { AnimatePresence } from 'framer-motion'

export default function GlobalPageTransitionHandler() {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)

  const { globalLoader, hideGlobalLoader } = useMarketplace()
  // Render translucent loader immediately on initial mount / page refresh (0ms delay)
  const [showInitialLoader, setShowInitialLoader] = useState(true)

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

  const isOverlayOpen = Boolean(globalLoader?.isOpen || showInitialLoader)

  return (
    <AnimatePresence mode="wait">
      {isOverlayOpen && (
        <AtelierGlobalLoader
          key={globalLoader?.isOpen ? 'active-global-loader' : 'initial-refresh-loader'}
          mode={globalLoader?.isOpen ? globalLoader.mode : 'page_switch'}
          title={globalLoader?.isOpen ? globalLoader.title : undefined}
          subtitle={globalLoader?.isOpen ? globalLoader.subtitle : 'NP Atelier'}
          durationMs={globalLoader?.isOpen ? globalLoader.durationMs : 1800}
          immediate={!globalLoader?.isOpen}
          onComplete={() => {
            if (globalLoader?.isOpen) {
              handleComplete()
            } else {
              setShowInitialLoader(false)
            }
          }}
        />
      )}
    </AnimatePresence>
  )
}
