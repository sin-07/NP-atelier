"use client"

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger)
}

let refreshTimer: number | null = null
function scheduleScrollTriggerRefresh() {
  if (typeof window === 'undefined') return
  if (refreshTimer !== null) {
    window.clearTimeout(refreshTimer)
  }
  refreshTimer = window.setTimeout(() => {
    refreshTimer = null
    ScrollTrigger.refresh()
  }, 160)
}

export interface GsapRevealOptions {
  threshold?: number
  rootMargin?: string
  y?: number
  yOffset?: number
  scale?: number
  duration?: number
  stagger?: number
  delay?: number
  targetSelector?: string
  selector?: string
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useGsapReveal<T extends HTMLElement = HTMLElement>(
  options: GsapRevealOptions = {}
) {
  const containerRef = useRef<T | null>(null)

  const {
    y = 22,
    yOffset,
    scale = 0.985,
    duration = 0.56,
    stagger = 0.055,
    delay = 0,
    targetSelector,
    selector,
  } = options

  const resolvedY = yOffset !== undefined ? yOffset : y
  const resolvedDuration = duration
  const resolvedSelector = selector || targetSelector || '.gsap-reveal-item'

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

    let addedScrollTrigger = false
    const isMobile = window.innerWidth < 768
    const shiftY = isMobile ? Math.min(resolvedY, 16) : resolvedY

    const ctx = gsap.context(() => {
      const matched = resolvedSelector ? Array.from(node.querySelectorAll(resolvedSelector)) : []
      const targets = matched.length > 0 ? matched : [node]
      const headings = Array.from(node.querySelectorAll('h1, h2, .heading-1, .heading-2'))
      const headingSet = new Set(headings)

      const viewportThreshold = window.innerHeight * 0.94

      targets.forEach((el, idx) => {
        if (headingSet.has(el)) return
        const rect = el.getBoundingClientRect()
        const isInView = rect.top < viewportThreshold

        if (isInView) {
          gsap.fromTo(
            el,
            { opacity: 0.78, y: Math.min(shiftY, 14), scale: 0.99 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: Math.min(resolvedDuration, 0.48),
              delay: delay + Math.min(idx * 0.035, 0.14),
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform,opacity',
            }
          )
        } else {
          addedScrollTrigger = true
          gsap.set(el, { opacity: 0, y: shiftY, scale })
          gsap.to(el, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: resolvedDuration,
            delay: delay + Math.min((idx % 4) * stagger, 0.18),
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 93%',
              once: true,
            },
          })
        }
      })

      // Pure GPU-composited rising heading animation (zero clipPath repaint thrash)
      headings.forEach((h, idx) => {
        const rect = h.getBoundingClientRect()
        const isInView = rect.top < viewportThreshold

        if (isInView) {
          gsap.fromTo(
            h,
            { opacity: 0.7, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.52,
              delay: Math.min(idx * 0.04, 0.12),
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform,opacity',
            }
          )
        } else {
          addedScrollTrigger = true
          gsap.set(h, {
            opacity: 0,
            y: isMobile ? 18 : 26,
          })
          gsap.to(h, {
            opacity: 1,
            y: 0,
            duration: Math.min(resolvedDuration * 1.05, 0.64),
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: h,
              start: 'top 94%',
              once: true,
            },
          })
        }
      })
    }, containerRef)

    if (addedScrollTrigger) {
      scheduleScrollTriggerRefresh()
    }

    return () => {
      ctx.revert()
    }
  }, [resolvedY, scale, resolvedDuration, stagger, delay, resolvedSelector])

  return { containerRef, ref: containerRef }
}

export interface GsapStaggerOptions {
  y?: number
  scale?: number
  duration?: number
  stagger?: number
}

/**
 * GPU-accelerated row-by-row ScrollTrigger.batch card reveal + instant filter re-glide.
 */
export function useGsapStagger<T extends HTMLElement = HTMLElement>(
  selector: string,
  deps: unknown[],
  options: GsapStaggerOptions = {}
) {
  const containerRef = useRef<T | null>(null)
  const {
    y = 22,
    scale = 0.975,
    duration = 0.48,
    stagger = 0.045,
  } = options

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

    let addedScrollTrigger = false
    const isMobile = window.innerWidth < 768
    const shiftY = isMobile ? Math.min(y, 14) : y

    const ctx = gsap.context(() => {
      const targets = Array.from(node.querySelectorAll(selector))
      if (targets.length === 0) return

      const viewportThreshold = window.innerHeight * 0.95
      const visibleNow: Element[] = []
      const belowFold: Element[] = []

      for (const el of targets) {
        const rect = el.getBoundingClientRect()
        if (rect.top < viewportThreshold) {
          visibleNow.push(el)
        } else {
          belowFold.push(el)
        }
      }

      if (visibleNow.length > 0) {
        gsap.fromTo(
          visibleNow,
          { opacity: 0.55, y: Math.min(shiftY, 16), scale: 0.98 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: Math.min(duration, 0.46),
            stagger: Math.min(0.04, 0.22 / visibleNow.length),
            ease: 'power3.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          }
        )
      }

      if (belowFold.length > 0) {
        addedScrollTrigger = true
        gsap.set(belowFold, { opacity: 0, y: shiftY, scale })
        ScrollTrigger.batch(belowFold, {
          start: 'top 93%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration,
              stagger,
              ease: 'power3.out',
              force3D: true,
              overwrite: 'auto',
              clearProps: 'transform,opacity',
            })
          },
        })
      }
    }, containerRef)

    if (addedScrollTrigger) {
      scheduleScrollTriggerRefresh()
    }

    return () => {
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return containerRef
}
