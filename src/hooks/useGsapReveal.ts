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
    threshold = 0.06,
    rootMargin = '0px 0px -45px 0px',
    y = 26,
    yOffset,
    scale = 0.975,
    duration = 0.92,
    stagger = 0.09,
    delay = 0,
    targetSelector,
    selector,
  } = options

  const resolvedY = yOffset !== undefined ? Math.max(yOffset, 22) : y
  const resolvedDuration = Math.max(duration, 0.75)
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
            stagger: { amount: Math.min(stagger * 5, 0.5), from: 'start' },
            delay,
            ease: 'power2.out',
            force3D: true,
            overwrite: 'auto',
            clearProps: 'transform,opacity',
          }
        )

        // Dedicated masked rising text animation on section headings
        const headings = node.querySelectorAll('h1, h2, .heading-1, .heading-2')
        if (headings.length > 0) {
          gsap.fromTo(
            headings,
            {
              opacity: Math.max(fromOpacity, 0.25),
              y: 40,
              clipPath: 'inset(0% 0% 100% 0%)',
            },
            {
              opacity: 1,
              y: 0,
              clipPath: 'inset(-8% -4% -14% -4%)',
              duration: customDuration * 1.08,
              stagger: 0.1,
              delay,
              ease: 'power3.out',
              force3D: true,
              overwrite: 'auto',
              clearProps: 'transform,opacity,clipPath',
            }
          )
        }
      }

      // Immediately glide in if already inside or above the viewport on mount
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > -40) {
        playReveal(0.82, Math.min(resolvedDuration, 0.78))
        return
      }

      // Trigger right as the section scrolls into view for slow editorial reveal
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !hasAnimatedRef.current) {
            playReveal(0.15, resolvedDuration)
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
  }, [threshold, rootMargin, resolvedY, scale, resolvedDuration, stagger, delay, resolvedSelector])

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
    x = 30,
    y = 18,
    scale = 0.968,
    duration = 0.85,
    stagger = 0.075,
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

        const cappedStagger = Math.min(stagger, 0.55 / targets.length)
        gsap.killTweensOf(targets)
        gsap.fromTo(
          targets,
          {
            opacity: 0.45,
            x: (i: number) => (i % 2 === 0 ? -x : x),
            y,
            scale,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: Math.max(duration, 0.72),
            stagger: cappedStagger,
            ease: 'power2.out',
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
