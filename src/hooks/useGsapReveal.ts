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
  }, 140)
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
    y = 38,
    yOffset,
    scale = 0.965,
    duration = 0.82,
    stagger = 0.08,
    delay = 0,
    targetSelector,
    selector,
  } = options

  const resolvedY = yOffset !== undefined ? Math.max(yOffset, 28) : y
  const resolvedDuration = Math.max(duration, 0.72)
  const resolvedSelector = selector || targetSelector || '.gsap-reveal-item'

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      const matched = resolvedSelector ? Array.from(node.querySelectorAll(resolvedSelector)) : []
      const targets = matched.length > 0 ? matched : [node]
      const headings = Array.from(node.querySelectorAll('h1, h2, .heading-1, .heading-2'))
      const headingSet = new Set(headings)

      const viewportThreshold = window.innerHeight * 0.94

      targets.forEach((el, idx) => {
        // Avoid double-animating elements that are themselves headings handled below
        if (headingSet.has(el)) return
        const rect = el.getBoundingClientRect()
        const isInView = rect.top < viewportThreshold

        if (isInView) {
          gsap.fromTo(
            el,
            { opacity: 0.75, y: 18, scale: 0.985 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.65,
              delay: delay + idx * 0.05,
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform,opacity',
            }
          )
        } else {
          gsap.set(el, { opacity: 0, y: resolvedY, scale })
          gsap.to(el, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: resolvedDuration,
            delay: delay + Math.min((idx % 4) * stagger, 0.24),
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              once: true,
            },
          })
        }
      })

      // Masked rising text animation on headings
      headings.forEach((h, idx) => {
        const rect = h.getBoundingClientRect()
        const isInView = rect.top < viewportThreshold

        if (isInView) {
          gsap.fromTo(
            h,
            { opacity: 0.5, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.78,
              delay: idx * 0.06,
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform,opacity',
            }
          )
        } else {
          gsap.set(h, {
            opacity: 0,
            y: 42,
            clipPath: 'inset(0% 0% 100% 0%)',
          })
          gsap.to(h, {
            opacity: 1,
            y: 0,
            clipPath: 'inset(-8% -4% -14% -4%)',
            duration: resolvedDuration * 1.08,
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,opacity,clipPath',
            scrollTrigger: {
              trigger: h,
              start: 'top 93%',
              once: true,
            },
          })
        }
      })
    }, containerRef)

    scheduleScrollTriggerRefresh()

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
    y = 42,
    scale = 0.945,
    duration = 0.72,
    stagger = 0.075,
  } = options

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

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
          { opacity: 0.35, y: 26, scale: 0.96 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.62,
            stagger: Math.min(0.055, 0.32 / visibleNow.length),
            ease: 'power3.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          }
        )
      }

      if (belowFold.length > 0) {
        gsap.set(belowFold, { opacity: 0, y, scale })
        ScrollTrigger.batch(belowFold, {
          start: 'top 92%',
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

    scheduleScrollTriggerRefresh()

    return () => {
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return containerRef
}
