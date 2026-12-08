"use client"

import { useState, useRef, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import {
  ArrowUpRight,
  HeartHandshake,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Users,
  Leaf,
  Minus,
  Plus,
  ShoppingBag,
  Waves,
  ArrowRight,
} from 'lucide-react'
import useReducedMotion from '../hooks/useReducedMotion'
import { fallbackCraftImage } from '../utils/fallbackImage'
import { useMarketplace } from '../context/MarketplaceContext'
import { useUIModals } from '../context/UIModalContext'

type DropKey = 'featured' | 'botanical' | 'monogram'

const DROP_TAB_META: Record<DropKey, { tabLabel: string; shortLabel: string }> = {
  featured: { tabLabel: 'Signature Drops', shortLabel: 'Signature' },
  botanical: { tabLabel: 'Curated Highlights', shortLabel: 'Curated' },
  monogram: { tabLabel: 'Latest Arrivals', shortLabel: 'Latest' },
}

const TAB_START_INDEX: Record<DropKey, number> = {
  featured: 0,
  botanical: 2,
  monogram: 4,
}

const VALUE_PERKS = [
  {
    icon: HeartHandshake,
    title: 'Direct Maker Studios',
    desc: 'Zero middlemen markup',
    highlight: '100% fair artisan value',
  },
  {
    icon: Sparkles,
    title: 'Authentic Handcrafted Art',
    desc: 'Handmade by skilled makers',
    highlight: 'Zero mass production',
  },
  {
    icon: ShieldCheck,
    title: 'Pan-India Fragile Courier',
    desc: 'Shockproof bubble & box',
    highlight: 'Safe transit guarantee',
  },
  {
    icon: PackageCheck,
    title: 'Plastic-Free Luxury Packaging',
    desc: 'Honeycomb paper & wax seal',
    highlight: 'Eco biodegradable wrap',
  },
]

export default function Hero({ initialProducts = [] }: { initialProducts?: any[] }) {
  const reduced = useReducedMotion()
  const { products, isProductsLoading, cart, addToCart, setCartQuantity, removeFromCart, setIsCartOpen, setActiveDepartment } = useMarketplace()
  const { openQuickView } = useUIModals()
  const [activeTab, setActiveTab] = useState<DropKey>('featured')

  const heroContainerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const resolvedProducts = products && products.length > 0 ? products : initialProducts

  const craftProducts = useMemo(
    () => (resolvedProducts || []).filter((p: any) => p.department !== 'aquarium'),
    [resolvedProducts]
  )

  const showcaseCards = useMemo(() => {
    if (craftProducts.length === 0) return []
    const startIdx = TAB_START_INDEX[activeTab] || 0
    const first = craftProducts[startIdx % craftProducts.length]
    const list = [first]
    if (craftProducts.length > 1) {
      list.push(craftProducts[(startIdx + 1) % craftProducts.length])
    }
    return list
  }, [craftProducts, activeTab])

  // GSAP Snappy Luxury Entrance Animation on Mount (never hides elements at opacity: 0)
  useEffect(() => {
    if (reduced) return
    const root = heroContainerRef.current
    if (!root) return

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out', force3D: true } })

      const headerEls = root.querySelectorAll('.gsap-hero-header, .gsap-hero-text')
      if (headerEls.length > 0) {
        tl.fromTo(
          headerEls,
          { y: 20 },
          { y: 0, duration: 0.78, stagger: 0.08, clearProps: 'transform' }
        )
      }

      const riseLines = root.querySelectorAll('.gsap-rise-line')
      if (riseLines.length > 0) {
        tl.fromTo(
          riseLines,
          { yPercent: 105, rotate: 1.1, opacity: 0.45 },
          {
            yPercent: 0,
            rotate: 0,
            opacity: 1,
            duration: 0.96,
            stagger: 0.14,
            ease: 'power4.out',
            clearProps: 'transform,opacity',
          },
          '<+0.04'
        )
      } else {
        const titleEls = root.querySelectorAll('.gsap-hero-title')
        if (titleEls.length > 0) {
          tl.fromTo(
            titleEls,
            { y: 34 },
            { y: 0, duration: 0.92, ease: 'power3.out', clearProps: 'transform' },
            '<+0.06'
          )
        }
      }

      const ctaEls = root.querySelectorAll('.gsap-hero-cta, .gsap-hero-trust')
      if (ctaEls.length > 0) {
        tl.fromTo(
          ctaEls,
          { y: 18 },
          { y: 0, duration: 0.72, stagger: 0.07, clearProps: 'transform' },
          '-=0.58'
        )
      }

      const cardEls = root.querySelectorAll('.gsap-hero-card')
      if (cardEls.length > 0) {
        tl.fromTo(
          cardEls,
          { y: 18, scale: 0.975 },
          { y: 0, scale: 1, duration: 0.62, stagger: 0.09, ease: 'power3.out', clearProps: 'transform' },
          '-=0.55'
        )
      }

      const perkEls = root.querySelectorAll('.gsap-hero-perk')
      if (perkEls.length > 0) {
        tl.fromTo(
          perkEls,
          { y: 20, scale: 0.98 },
          { y: 0, scale: 1, duration: 0.72, stagger: 0.08, clearProps: 'transform' },
          '-=0.55'
        )
      }

      // Feather-light GPU ambient drift on background glow orbs
      const orbEls = root.querySelectorAll('.gsap-hero-orb')
      if (orbEls.length > 0) {
        gsap.to(orbEls, {
          y: 'random(-10, 10)',
          x: 'random(-8, 8)',
          duration: 6.5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          stagger: 0.7,
          force3D: true,
        })
      }
    }, heroContainerRef)

    return () => ctx.revert()
  }, [reduced])

  // Preload secondary Hero tab images during browser idle time so initial LCP stays unblocked
  useEffect(() => {
    if (typeof window === 'undefined' || craftProducts.length <= 2) return
    const preload = () => {
      craftProducts.slice(2, 6).forEach((p: any) => {
        if (p?.image) {
          const img = new window.Image()
          img.src = p.image
        }
      })
    }
    const ric = (window as any).requestIdleCallback as
      | ((cb: () => void, opts?: { timeout: number }) => number)
      | undefined
    if (ric) {
      const id = ric(preload, { timeout: 2000 })
      return () => (window as any).cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(preload, 1200)
    return () => window.clearTimeout(timer)
  }, [craftProducts])

  // Silky Smooth Tab Change & Card Load Animation
  const isHeroTabInitial = useRef(true)
  useEffect(() => {
    if (isHeroTabInitial.current) {
      isHeroTabInitial.current = false
      return
    }
    if (reduced || !stageRef.current) return
    const cards = stageRef.current.querySelectorAll('.gsap-hero-card')
    if (cards.length === 0) return
    gsap.killTweensOf(cards)
    gsap.fromTo(
      cards,
      {
        opacity: 0.88,
        y: 14,
        scale: 0.975,
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.48,
        stagger: 0.06,
        ease: 'power3.out',
        force3D: true,
        clearProps: 'transform,opacity',
      }
    )
  }, [activeTab, showcaseCards.length, reduced])

  const mouseRafRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (mouseRafRef.current) {
        cancelAnimationFrame(mouseRafRef.current)
      }
    }
  }, [])

  // GSAP Interactive 3D Parallax on Stage - Throttled with RAF for 60/120fps smoothness
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !stageRef.current || typeof window === 'undefined' || window.innerWidth < 1024) return
    const clientX = e.clientX
    const clientY = e.clientY

    if (mouseRafRef.current) return

    mouseRafRef.current = requestAnimationFrame(() => {
      mouseRafRef.current = null
      const stage = stageRef.current
      if (!stage) return
      const rect = stage.getBoundingClientRect()
      const xRatio = (clientX - rect.left) / rect.width - 0.5
      const yRatio = (clientY - rect.top) / rect.height - 0.5
      const cards = stage.querySelectorAll('.gsap-hero-card')
      if (cards.length === 0) return

      gsap.to(cards, {
        x: xRatio * 8,
        y: yRatio * 8,
        rotateY: xRatio * 4,
        rotateX: -yRatio * 4,
        transformPerspective: 1000,
        duration: 0.3,
        ease: 'power1.out',
        overwrite: 'auto',
      })
    })
  }

  const handleMouseLeave = () => {
    if (mouseRafRef.current) {
      cancelAnimationFrame(mouseRafRef.current)
      mouseRafRef.current = null
    }
    const stage = stageRef.current
    if (!stage) return
    const cards = stage.querySelectorAll('.gsap-hero-card')
    if (cards.length === 0) return
    gsap.to(cards, {
      x: 0,
      y: 0,
      rotateY: 0,
      rotateX: 0,
      duration: 0.45,
      ease: 'power2.out',
      overwrite: 'auto',
    })
  }

  const handleQuickAdd = (product: any) => {
    addToCart(product, 1)
    setIsCartOpen(true)
  }

  const handleDepartmentJump = (dept: 'all' | 'crafts' | 'aquarium') => {
    if (setActiveDepartment) {
      setActiveDepartment(dept)
    }
    if (dept === 'aquarium') {
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
      return
    }
    const collectionEl = document.getElementById('collection')
    if (collectionEl) {
      collectionEl.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <section id="home" className="section-shell pt-4 sm:pt-8">
      {/* Grand Architectural Canvas */}
      <div
        ref={heroContainerRef}
        className="gsap-gpu relative overflow-hidden rounded-[2.5rem] border border-[#8C6D46]/25 bg-gradient-to-br from-[#FAF7F2] via-[#F5F0E8] to-[#EDE4DD] p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_rgba(72,54,30,0.09),0_0_1px_1px_rgba(139,109,71,0.18)]"
      >
        {/* Soft Ambient Radiance Highlights */}
        <div
          className="gsap-hero-orb absolute -left-20 -top-20 h-80 w-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(212,175,120,0.20) 0%, transparent 70%)' }}
        />
        <div
          className="gsap-hero-orb absolute right-0 top-1/3 h-96 w-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(184,146,90,0.16) 0%, transparent 70%)' }}
        />
        <div
          className="gsap-hero-orb absolute -bottom-20 left-1/3 h-80 w-80 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.12) 0%, transparent 70%)' }}
        />

        {/* Top Architectural Header Bar */}
        <div className="gsap-hero-header relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#8C6D46]/22 pb-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="section-eyebrow">
              <Sparkles className="h-3.5 w-3.5 text-[#8C6838]" />
              Haute Artisan Craft & Couture Atelier
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8C6D46]/28 bg-[#FAF6EF] px-3 py-1 text-xs font-bold text-[#7A5B32] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#8C6838]" />
              Direct Artisan Collective
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#8C6D46]/25 bg-[#FAF6EF] px-3.5 py-1 text-xs font-semibold text-[#141210]">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Artisan Drops Shipping Nationwide</span>
          </div>
        </div>

        {/* Main Content Grid: Left Editorial + Right Dual Showcase Stage */}
        <div className="relative z-10 mt-8 grid items-center gap-10 lg:grid-cols-[1.05fr_1.15fr] lg:gap-12">
          {/* Left Editorial Column */}
          <div className="max-w-xl">
            <h1 className="gsap-hero-title font-tagline text-4xl sm:text-5xl lg:text-[4rem] font-semibold tracking-tight text-[#141210] leading-[1.06]">
              <span className="block overflow-hidden pb-1">
                <span className="gsap-rise-line block">Where Fine Art</span>
              </span>
              <span className="block overflow-hidden pb-1.5">
                <span className="gsap-rise-line block italic font-medium text-gold-gradient font-tagline">
                  Meets Master Craft.
                </span>
              </span>
            </h1>

            <p className="gsap-hero-text body-lead mt-5 sm:text-xl text-[#524436] leading-relaxed">
              Discover genuine artisan handmade jewelry, wild botanical resin art, personalized monogram keepsakes, and creative DIY craft kits handcrafted with love by verified independent makers.
            </p>

            {/* CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => handleDepartmentJump('crafts')}
                className="gsap-hero-cta btn-primary py-4 px-7 text-sm font-bold tracking-wide shadow-md group cursor-pointer text-center justify-center flex items-center gap-2"
              >
                <span>Explore Artisan Drops</span>
                <ArrowUpRight className="h-4 w-4 stroke-[2.5] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <button
                type="button"
                onClick={() => handleDepartmentJump('aquarium')}
                className="gsap-hero-cta inline-flex items-center justify-center gap-2.5 rounded-full px-6 py-4 text-sm font-bold tracking-wide cursor-pointer border border-teal-700/35 bg-[#E7F4F1] text-teal-900 shadow-sm transition hover:border-teal-600 hover:bg-[#D6ECE7] hover:text-teal-950 hover:shadow-[0_6px_20px_rgba(20,184,166,0.16)] hover:-translate-y-0.5 group"
              >
                <Waves className="h-4 w-4 text-teal-700 transition-transform duration-200 group-hover:scale-110" />
                <span>Exotic Aquatics</span>
                <ArrowRight className="h-3.5 w-3.5 text-teal-700/80 stroke-[2.5]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const makersEl = document.getElementById('makers')
                  if (makersEl) {
                    makersEl.scrollIntoView({ behavior: 'smooth' })
                  }
                }}
                className="gsap-hero-cta inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-xs font-semibold tracking-wide cursor-pointer border border-[#8C6D46]/30 bg-[#FAF6EF] text-[#5C4D3C] shadow-2xs transition hover:border-[#8C6D46]/65 hover:text-[#141210] hover:bg-[#F3ECE0]"
              >
                <Users className="h-3.5 w-3.5 text-[#7A5B32]" />
                <span>Meet Atelier Makers</span>
              </button>
            </div>

            {/* Guarantee Strip */}
            <div className="gsap-hero-trust mt-10 flex flex-wrap items-center gap-6 border-t border-[#8C6D46]/22 pt-6">
              <div className="text-xs font-semibold text-[#5C4D3C]">
                <p className="font-bold text-[#141210] flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-[#7A5B32]" /> 100% Eco Packaging
                </p>
                <p className="text-[#6B5A48] text-[11px]">Biodegradable boxes & honeycomb wrap</p>
              </div>

              <div className="hidden h-8 w-px bg-[#8C6D46]/25 sm:block" />

              <div className="text-xs font-semibold text-[#5C4D3C]">
                <p className="font-bold text-[#141210] flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7A5B32]" /> Fragile Transit Protection
                </p>
                <p className="text-[#6B5A48] text-[11px]">Shockproof layers & express tracking nationwide</p>
              </div>
            </div>
          </div>

          {/* Right Dual-World Showcase Bento Stage with GSAP Parallax */}
          <div
            ref={stageRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative"
          >
            {/* Interactive Drop Selector Pills */}
            <div className="mb-3 sm:mb-4">
              <div className="flex items-center justify-between gap-2 mb-2 px-1">
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#7A5B32] flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-[#8C6838]" />
                  <span>Curated Drop Collections</span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#6B5A48] hidden xs:inline-flex items-center gap-1">
                  <span>Tap to switch showcase</span>
                  <span className="text-[#8C6838]">✦</span>
                </span>
              </div>

              {/* Seamless Full-Width 3-Tab Segmented Switcher with Smooth Sliding Pill */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl sm:rounded-full border border-[#8C6D46]/28 bg-[#EFE8DC] p-1 shadow-xs relative">
                {(Object.keys(DROP_TAB_META) as DropKey[]).map((key) => {
                  const isActive = activeTab === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveTab(key)}
                      className={`relative rounded-xl sm:rounded-full py-1.5 sm:py-2 px-1 sm:px-3 text-center text-[11px] sm:text-xs font-bold transition-colors duration-200 cursor-pointer truncate ${
                        isActive
                          ? 'text-[#141210]'
                          : 'text-[#5C4D3C] hover:text-[#141210]'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="heroDropTabPill"
                          className="absolute inset-0 rounded-xl sm:rounded-full bg-[#D4AF78] shadow-xs"
                          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        />
                      )}
                      <span className="relative z-10 hidden sm:inline">{DROP_TAB_META[key].tabLabel}</span>
                      <span className="relative z-10 sm:hidden">{DROP_TAB_META[key].shortLabel}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Live Admin-Curated Stage Cards (with Skeleton Loader while fetching DB) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
              {isProductsLoading && showcaseCards.length === 0 ? (
                [0, 1].map((skeletonIdx) => (
                  <div
                    key={`hero-skeleton-${skeletonIdx}`}
                    className="rounded-[2rem] border border-[#8C6D46]/24 bg-[#FCF9F4] p-3.5 shadow-[0_12px_30px_rgba(72,54,30,0.06)] animate-pulse"
                  >
                    <div className="aspect-[4/5] w-full rounded-[1.4rem] bg-[#E8DFD1]" />
                    <div className="mt-3 px-1 flex items-center justify-between gap-2">
                      <div className="space-y-1.5 flex-1">
                        <div className="h-2.5 w-24 rounded-full bg-[#E5DCCD]" />
                        <div className="h-3 w-32 rounded-full bg-[#E5DCCD]" />
                      </div>
                      <div className="h-7 w-16 rounded-full bg-[#E5DCCD]" />
                    </div>
                  </div>
                ))
              ) : showcaseCards.length === 0 ? (
                <div className="sm:col-span-2 rounded-[2rem] border border-dashed border-[#8C6D46]/35 bg-[#FCF9F4]/90 p-8 sm:p-10 text-center space-y-3 shadow-xs">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#EFE8DC] text-[#7A5B32]">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h3 className="font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                    Fresh Artisan Creations Coming Soon
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5C4D3C] max-w-md mx-auto">
                    Our studio catalog updates live as new handmade pieces are published. Check back shortly or explore below.
                  </p>
                </div>
              ) : (
                showcaseCards.map((item: any, cardIdx: number) => {
                  const itemInCart = cart?.find(
                    (c: any) =>
                      (String(c.cartItemId) === String(item.id) ||
                        String(c.productId) === String(item.id)) &&
                      !c.customization
                  )
                  const qty = itemInCart ? itemInCart.quantity : 0
                  const badgeLabel = item.badges?.[0] ? `✦ ${item.badges[0]}` : '✦ Artisan Craft'
                  const formattedPrice = String(item.price || '').startsWith('₹')
                    ? String(item.price)
                    : `₹${item.price}`

                  return (
                    <article
                      key={`${item.id}-${cardIdx}`}
                      onClick={() => openQuickView(item)}
                      className="gsap-hero-card group relative overflow-hidden rounded-[2rem] border border-[#8C6D46]/28 bg-gradient-to-b from-[#FCF9F4] via-[#FAF6EE] to-[#F3ECE0] p-3.5 shadow-[0_12px_30px_rgba(72,54,30,0.09)] transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-1 hover:border-[#B8925A] hover:shadow-[0_16px_36px_rgba(72,54,30,0.14)] cursor-pointer"
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.4rem] bg-[#EDE4DD] border border-[#8C6D46]/22">
                        <img
                          src={item.image || fallbackCraftImage}
                          alt={item.title}
                          loading="eager"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.src = fallbackCraftImage
                          }}
                          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 pointer-events-none" />

                        {/* Top Floating Badge */}
                        <div className="absolute left-2.5 top-2.5">
                          <span className="inline-flex items-center rounded-full border border-[#6D5738]/50 bg-[#0B0B0A]/90 px-2.5 py-1 text-[10px] font-bold text-[#D4AF78] shadow-xs">
                            {badgeLabel}
                          </span>
                        </div>

                        {/* Bottom Image Overlay Tag */}
                        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#151412]/90 border border-[#6D5738]/45 px-3 py-1.5 shadow-sm">
                          <span className="text-[11px] font-bold text-[#F5EBDD] truncate max-w-[140px]">
                            {item.title}
                          </span>
                          <span className="font-extrabold text-[#D4AF78] text-xs shrink-0">
                            {formattedPrice}
                          </span>
                        </div>
                      </div>

                      {/* Card Sub-Info & Action */}
                      <div className="mt-3 px-1 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A5B32] block truncate">
                            {item.category}
                          </span>
                          <p className="text-xs text-[#5C4D3C] font-medium truncate">
                            {item.artisanName || 'NP Atelier Studio'}
                          </p>
                        </div>

                        {qty > 0 ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-full bg-[#EFE8DC] border border-[#D4AF78] p-1 shadow-xs shrink-0"
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => {
                                if (qty <= 1) removeFromCart(item.id)
                                else setCartQuantity(item.id, qty - 1)
                              }}
                              className="grid h-6 w-6 place-items-center rounded-full bg-[#FAF6EF] text-[#7A5B32] hover:bg-[#E7DDD0] transition active:scale-90 cursor-pointer"
                            >
                              <Minus className="h-3 w-3 stroke-[2.8]" />
                            </button>
                            <span className="px-1 text-xs font-black text-[#141210] min-w-5 text-center font-mono">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => setCartQuantity(item.id, qty + 1)}
                              className="grid h-6 w-6 place-items-center rounded-full bg-[#D4AF78] text-[#141210] hover:bg-[#E5C18A] transition active:scale-90 cursor-pointer shadow-xs"
                            >
                              <Plus className="h-3 w-3 stroke-[2.8]" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleQuickAdd(item)
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF78] via-[#ECC872] to-[#D4AF78] border border-[#F5DC9A]/60 px-3.5 py-1.5 text-xs font-extrabold text-[#141210] shadow-[0_2px_10px_rgba(212,175,120,0.25)] transition hover:brightness-105 active:scale-95 cursor-pointer shrink-0"
                            title={`Add ${item.title} to bag`}
                          >
                            <ShoppingBag className="h-3 w-3" />
                            <span>Bag</span>
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })
              )}
            </div>

            {/* Bottom Quick Feature Strip */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#8C6D46]/25 bg-[#FCF9F4]/95 px-4 py-2.5 shadow-[0_4px_16px_rgba(72,54,30,0.06)] backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-bold text-[#141210]">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[#EFE8DC] border border-[#8C6D46]/30 text-[#7A5B32] text-[10px] font-black shrink-0">
                  ✦
                </span>
                <span className="leading-tight">All bespoke crafts ship in honeycomb protective packaging with wax seal presentation</span>
              </div>
              <a
                href="#collection"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7A5B32] hover:text-[#141210] transition-colors shrink-0"
              >
                <span>{craftProducts.length > 0 ? `View All ${craftProducts.length} Crafts` : 'Explore All Crafts'}</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Value Perks 4-Column Grid with GSAP Stagger */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 border-t border-[#8C6D46]/22 pt-8">
          {VALUE_PERKS.map((perk, i) => (
            <div
              key={i}
              className="gsap-hero-perk group h-full flex flex-col justify-between rounded-2xl border border-[#8C6D46]/24 bg-gradient-to-b from-[#FCF9F4] via-[#FAF6EE] to-[#F3ECE0] p-4 sm:p-4.5 shadow-[0_8px_24px_rgba(72,54,30,0.07)] transition-[border-color,box-shadow,transform] duration-300 ease-out hover:-translate-y-1 hover:border-[#B8925A] hover:shadow-[0_12px_28px_rgba(72,54,30,0.12)]"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EFE8DC] border border-[#8C6D46]/28 text-[#7A5B32] shadow-xs group-hover:scale-105 group-hover:border-[#8C6D46] transition-all duration-300">
                  <perk.icon className="h-5 w-5 text-[#7A5B32]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-tagline text-sm sm:text-base font-bold text-[#141210] leading-snug group-hover:text-[#7A5B32] transition-colors break-words">
                    {perk.title}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#5C4D3C] mt-1 leading-relaxed break-words">
                    {perk.desc}
                  </p>
                </div>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#8C6D46]/18 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE8DC] border border-[#8C6D46]/25 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B32] shadow-2xs whitespace-normal break-words">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8C6838] inline-block shrink-0" />
                  <span>{perk.highlight}</span>
                </span>
                <span className="text-[10px] font-bold text-[#75624C] group-hover:text-[#7A5B32] transition-colors shrink-0">
                  0{i + 1}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
