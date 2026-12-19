"use client"

import { useEffect, useRef, useCallback, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMarketplace } from '../context/MarketplaceContext'
import AtelierGlobalLoader from './AtelierGlobalLoader'
import { AnimatePresence } from 'framer-motion'

export default function GlobalPageTransitionHandler() {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)
  const mountTimeRef = useRef(Date.now())

  const { globalLoader, hideGlobalLoader, activeDepartment } = useMarketplace()
  const prevDeptRef = useRef(activeDepartment)

  // Single unified translucent loader for initial mount/refresh and route/department switches
  const [transitionLoader, setTransitionLoader] = useState<{
    isOpen: boolean
    immediate: boolean
  }>({
    isOpen: true,
    immediate: true,
  })

  // Trigger translucent loader on route or department switch (ignoring initial hydration sync)
  useEffect(() => {
    const routeChanged = prevPathnameRef.current !== pathname
    const deptChanged = prevDeptRef.current !== activeDepartment

    if (routeChanged || deptChanged) {
      prevPathnameRef.current = pathname
      prevDeptRef.current = activeDepartment

      // Ignore initial department hydration within the first 700ms so loader never double-fires
      const isInitialHydration = !routeChanged && Date.now() - mountTimeRef.current < 700
      if (isInitialHydration) return

      if (!globalLoader?.isOpen) {
        setTransitionLoader((prev) =>
          prev.isOpen ? prev : { isOpen: true, immediate: false }
        )
      }
    }
  }, [pathname, activeDepartment, globalLoader?.isOpen])

  // Safety fallback: never let a global loader hang on screen
  useEffect(() => {
    if (!globalLoader?.isOpen) {
      if (typeof document !== 'undefined' && document.body.style.overflow === 'hidden') {
        document.body.style.overflow = ''
      }
      return
    }

    const maxWait = Math.max(2150, (globalLoader.durationMs || 1800) + 350)
    const safetyTimer = setTimeout(() => {
      if (globalLoader?.onComplete) {
        try {
          globalLoader.onComplete()
        } catch { }
      }
      hideGlobalLoader()
      if (typeof document !== 'undefined' && document.body.style.overflow === 'hidden') {
        document.body.style.overflow = ''
      }
    }, maxWait)

    return () => clearTimeout(safetyTimer)
  }, [globalLoader, hideGlobalLoader])

  const handleComplete = useCallback(() => {
    if (globalLoader?.onComplete) {
      try {
        globalLoader.onComplete()
      } catch { }
    }
    hideGlobalLoader()
    if (typeof document !== 'undefined' && document.body.style.overflow === 'hidden') {
      document.body.style.overflow = ''
    }
  }, [globalLoader, hideGlobalLoader])

  const isGlobalOpen = Boolean(globalLoader?.isOpen)
  const isOverlayOpen = isGlobalOpen || transitionLoader.isOpen

  return (
    <AnimatePresence mode="wait">
      {isOverlayOpen && (
        <AtelierGlobalLoader
          key={isGlobalOpen ? 'active-global-loader' : 'page-switch-loader'}
          mode={isGlobalOpen && globalLoader ? globalLoader.mode : 'page_switch'}
          title={isGlobalOpen && globalLoader ? globalLoader.title : undefined}
          subtitle={isGlobalOpen && globalLoader ? globalLoader.subtitle : undefined}
          durationMs={isGlobalOpen && globalLoader ? globalLoader.durationMs : 1600}
          immediate={!isGlobalOpen && transitionLoader.immediate}
          onComplete={() => {
            if (isGlobalOpen) {
              handleComplete()
            } else {
              setTransitionLoader((prev) => ({ ...prev, isOpen: false }))
            }
          }}
        />
      )}
    </AnimatePresence>
  )
}
