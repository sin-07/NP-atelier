"use client"

import { useEffect, useRef } from 'react'
import gsap from 'gsap'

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
  const hasAnimatedRef = useRef(false)

  const {
    threshold = 0.04,
    rootMargin = '0px 0px 140px 0px',
    y = 14,
    yOffset,
    scale = 0.985,
    duration = 0.46,
    stagger = 0.045,
    delay = 0,
    targetSelector,
    selector,
  } = options

  const resolvedY = yOffset !== undefined ? Math.min(yOffset, 18) : y
  const resolvedSelector = selector || targetSelector || '.gsap-reveal-item'

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

    let observer: IntersectionObserver | null = null

    const ctx = gsap.context(() => {
      const getTargets = () => {
        const matched = resolvedSelector ? node.querySelectorAll(resolvedSelector) : null
        return matched && matched.length > 0 ? matched : [node]
      }

      const playReveal = (fromOpacity: number, customDuration: number) => {
        if (hasAnimatedRef.current) return
        hasAnimatedRef.current = true
        observer?.disconnect()

        const targets = getTargets()
        if (!targets || targets.length === 0) return
        gsap.fromTo(
          targets,
          { opacity: fromOpacity, y: resolvedY, scale },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: customDuration,
            stagger: { amount: Math.min(stagger * 5, 0.24), from: 'start' },
            delay,
            ease: 'power3.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          }
        )
      }

      // Immediately glide in if already inside or above the viewport on mount
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.96 && rect.bottom > -40) {
        playReveal(0.9, Math.min(duration, 0.4))
        return
      }

      // Ahead-of-scroll observer so animations begin before sections enter frame
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            playReveal(0.08, duration)
          }
        },
        { threshold, rootMargin }
      )

      observer.observe(node)
    }, containerRef)

    return () => {
      observer?.disconnect()
      ctx.revert()
    }
  }, [threshold, rootMargin, resolvedY, scale, duration, stagger, delay, resolvedSelector])

  return { containerRef, ref: containerRef }
}

export interface GsapStaggerOptions {
  x?: number
  y?: number
  scale?: number
  duration?: number
  stagger?: number
}

/**
 * GPU-accelerated left-right alternating stagger animation for dynamic card grids.
 * Triggers cleanly when scrolled into view or when filters/data update (never hides cards at opacity 0).
 */
export function useGsapStagger<T extends HTMLElement = HTMLElement>(
  selector: string,
  deps: unknown[],
  options: GsapStaggerOptions = {}
) {
  const containerRef = useRef<T | null>(null)
  const {
    x = 26,
    y = 10,
    scale = 0.972,
    duration = 0.52,
    stagger = 0.045,
  } = options

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof window === 'undefined') return
    if (prefersReducedMotion()) return

    let observer: IntersectionObserver | null = null
    let hasPlayed = false

    const ctx = gsap.context(() => {
      const playGridReveal = () => {
        if (hasPlayed) return
        const targets = node.querySelectorAll(selector)
        if (!targets || targets.length === 0) return
        hasPlayed = true
        observer?.disconnect()

        const cappedStagger = Math.min(stagger, 0.34 / targets.length)
        gsap.killTweensOf(targets)
        gsap.fromTo(
          targets,
          {
            opacity: 0.55,
            x: (i: number) => (i % 2 === 0 ? -x : x),
            y,
            scale,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration,
            stagger: cappedStagger,
            ease: 'power3.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          }
        )
      }

      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
        playGridReveal()
        return
      }

      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            playGridReveal()
          }
        },
        { threshold: 0.04, rootMargin: '0px 0px -30px 0px' }
      )
      observer.observe(node)
    }, containerRef)

    return () => {
      observer?.disconnect()
      ctx.revert()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return containerRef
}
