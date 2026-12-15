"use client"

import { useEffect, useRef, useState, startTransition } from 'react'
import dynamic from 'next/dynamic'
import gsap from 'gsap'
import Navbar from './Navbar'
import Hero from './Hero'
import HandmadeGallery from './HandmadeGallery'
import AcquarioTropicale from './AcquarioTropicale'
import Footer from './Footer'
import ToastContainer from './ToastContainer'
import BackToTop from './BackToTop'
import MobileBottomDock from './MobileBottomDock'
import { useMarketplace } from '../context/MarketplaceContext'
import type { Product } from '../data/products'

// Dynamically imported below-the-fold Craft sections to keep initial bundle lean
const ArtisanSpotlight = dynamic(() => import('./ArtisanSpotlight'))
const Testimonials = dynamic(() => import('./Testimonials'))
const FaqSection = dynamic(() => import('./FaqSection'))
const Newsletter = dynamic(() => import('./Newsletter'))
const DeveloperSection = dynamic(() => import('./DeveloperSection'))

export default function HomePage({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const { activeDepartment, isAquaticTheme } = useMarketplace()
  const isAquariumView = activeDepartment === 'aquarium'

  const prevViewRef = useRef<boolean>(isAquariumView)
  const worldStageRef = useRef<HTMLDivElement>(null)
  const [showCraftSecondary, setShowCraftSecondary] = useState(true)

  useEffect(() => {
    if (prevViewRef.current === isAquariumView) return
    const goingToAquarium = isAquariumView
    prevViewRef.current = isAquariumView

    let deferTimer: number | null = null
    if (!goingToAquarium) {
      setShowCraftSecondary(false)
      deferTimer = window.setTimeout(() => {
        startTransition(() => setShowCraftSecondary(true))
      }, 280)
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return () => {
        if (deferTimer !== null) window.clearTimeout(deferTimer)
      }
    }

    const stage = worldStageRef.current
    if (!stage) {
      return () => {
        if (deferTimer !== null) window.clearTimeout(deferTimer)
      }
    }

    const ctx = gsap.context(() => {
      gsap.killTweensOf(stage)
      gsap.fromTo(
        stage,
        {
          opacity: 0.35,
          x: goingToAquarium ? '14vw' : '-14vw',
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.44,
          ease: 'power3.out',
          force3D: true,
          clearProps: 'transform,opacity',
        }
      )
    })

    return () => {
      if (deferTimer !== null) window.clearTimeout(deferTimer)
      ctx.revert()
    }
  }, [isAquariumView])

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden ${isAquaticTheme
          ? 'bg-[#F0F7FC] text-[#0A2540] selection:bg-[#E11D48]/20 selection:text-[#0A2540]'
          : 'selection:bg-[#D4AF78]/30 selection:text-[#382606]'
        }`}
    >
      {/* Toast Notifications */}
      <ToastContainer />

      {/* Navigation */}
      <Navbar />

      {/* Main Content Flow with Fast GPU GSAP World Transition */}
      <main className="pt-28 sm:pt-32 pb-24 sm:pb-0 overflow-x-hidden">
        <div ref={worldStageRef} className="w-full will-change-transform">
          {isAquariumView ? (
            <AcquarioTropicale initialProducts={initialProducts} />
          ) : (
            <>
              <Hero initialProducts={initialProducts} />
              <HandmadeGallery initialProducts={initialProducts} />
              <div id="makers">
                {showCraftSecondary && <ArtisanSpotlight />}
              </div>
              {showCraftSecondary && (
                <>
                  <Testimonials />
                  <FaqSection />
                  <Newsletter />
                </>
              )}
            </>
          )}
        </div>
      </main>

      {/* Developer Specification Strip (Directly Above Footer) */}
      <DeveloperSection />

      {/* Footer */}
      <Footer />

      {/* Mobile Floating Bottom Dock */}
      <MobileBottomDock />

      {/* Back to Top & WhatsApp Stack */}
      <BackToTop />
    </div>
  )
}
