"use client"

import { useEffect, useRef, useCallback, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useMarketplace } from '../context/MarketplaceContext'
import AtelierGlobalLoader from './AtelierGlobalLoader'
import { AnimatePresence } from 'framer-motion'

export default function GlobalPageTransitionHandler() {
  const pathname = usePathname()
  const prevPathnameRef = useRef(pathname)

  const { globalLoader, hideGlobalLoader, activeDepartment } = useMarketplace()
  const prevDeptRef = useRef(activeDepartment)

  // Render translucent loader immediately on initial mount / refresh, and on every page/department switch
  const [transitionLoader, setTransitionLoader] = useState<{
    isOpen: boolean
    key: number
    immediate: boolean
  }>({
    isOpen: true,
    key: 0,
    immediate: true,
  })

  // Trigger translucent loader on every route or department switch
  useEffect(() => {
    const routeChanged = prevPathnameRef.current !== pathname
    const deptChanged = prevDeptRef.current !== activeDepartment

    if (routeChanged || deptChanged) {
      prevPathnameRef.current = pathname
      prevDeptRef.current = activeDepartment

      if (!globalLoader?.isOpen) {
        setTransitionLoader((prev) => ({
          isOpen: true,
          key: prev.key + 1,
          immediate: false,
        }))
      }
    }
  }, [pathname, activeDepartment, globalLoader?.isOpen])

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

  const isGlobalOpen = Boolean(globalLoader?.isOpen)
  const isOverlayOpen = isGlobalOpen || transitionLoader.isOpen

  return (
    <AnimatePresence mode="wait">
      {isOverlayOpen && (
        <AtelierGlobalLoader
          key={isGlobalOpen ? 'active-global-loader' : `page-switch-loader-${transitionLoader.key}`}
          mode={isGlobalOpen && globalLoader ? globalLoader.mode : 'page_switch'}
          title={isGlobalOpen && globalLoader ? globalLoader.title : undefined}
          subtitle={isGlobalOpen && globalLoader ? globalLoader.subtitle : 'NP Atelier'}
          durationMs={isGlobalOpen && globalLoader ? globalLoader.durationMs : 1400}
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
