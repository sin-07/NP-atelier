"use client"

import { useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import gsap from 'gsap'
import Navbar from './Navbar'
import Hero from './Hero'
import HandmadeGallery from './HandmadeGallery'
import Footer from './Footer'
import ToastContainer from './ToastContainer'
import BackToTop from './BackToTop'
import MobileBottomDock from './MobileBottomDock'
import { useMarketplace } from '../context/MarketplaceContext'

// Dynamically imported sections & Aquarium world to minimize initial Craft storefront JS bundle
const AcquarioTropicale = dynamic(() => import('./AcquarioTropicale'))
const ArtisanSpotlight = dynamic(() => import('./ArtisanSpotlight'))
const Testimonials = dynamic(() => import('./Testimonials'))
const FaqSection = dynamic(() => import('./FaqSection'))
const Newsletter = dynamic(() => import('./Newsletter'))

export default function HomePage() {
  const { activeDepartment, isAquaticTheme } = useMarketplace()
  const isAquariumView = activeDepartment === 'aquarium'

  const prevViewRef = useRef<boolean>(isAquariumView)
  const worldStageRef = useRef<HTMLDivElement>(null)
  const curtainVeilRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (prevViewRef.current === isAquariumView) return
    const goingToAquarium = isAquariumView
    prevViewRef.current = isAquariumView

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const ctx = gsap.context(() => {
      if (curtainVeilRef.current) {
        gsap.killTweensOf(curtainVeilRef.current)
        gsap.fromTo(
          curtainVeilRef.current,
          {
            autoAlpha: 0,
            xPercent: goingToAquarium ? 35 : -35,
            scale: 0.94,
          },
          {
            keyframes: [
              { autoAlpha: 0.9, xPercent: 0, scale: 1.02, duration: 0.24, ease: 'power2.out' },
              {
                autoAlpha: 0,
                xPercent: goingToAquarium ? -35 : 35,
                scale: 1.06,
                duration: 0.38,
                ease: 'power3.inOut',
              },
            ],
            force3D: true,
          }
        )
      }

      if (worldStageRef.current) {
        gsap.killTweensOf(worldStageRef.current)
        gsap.fromTo(
          worldStageRef.current,
          {
            opacity: 0.38,
            x: goingToAquarium ? 44 : -44,
            y: 14,
            scale: 0.988,
          },
          {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.58,
            ease: 'power3.out',
            force3D: true,
            clearProps: 'transform,opacity',
          }
        )
      }
    })

    return () => ctx.revert()
  }, [isAquariumView])

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden transition-colors duration-300 ${
        isAquaticTheme
          ? 'bg-[#F0F7FC] text-[#0A2540] selection:bg-[#E11D48]/20 selection:text-[#0A2540]'
          : 'selection:bg-[#D4AF78]/30 selection:text-[#382606]'
      }`}
    >
      {/* GSAP Atmospheric Shimmer Veil during Artisan Crafts <-> Acquario Tropicale switch */}
      <div
        ref={curtainVeilRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          visibility: 'hidden',
          background: isAquariumView
            ? 'radial-gradient(circle at 60% 35%, rgba(14,165,233,0.22) 0%, rgba(16,185,129,0.16) 42%, transparent 74%)'
            : 'radial-gradient(circle at 40% 35%, rgba(212,175,120,0.26) 0%, rgba(245,240,232,0.18) 42%, transparent 74%)',
        }}
        className="pointer-events-none fixed inset-0 z-[90]"
      />

      {/* Toast Notifications */}
      <ToastContainer />

      {/* Navigation */}
      <Navbar />

      {/* Main Content Flow with GSAP World Transition */}
      <main className="pt-28 sm:pt-32 pb-24 sm:pb-0 overflow-x-hidden">
        <div ref={worldStageRef} className="w-full will-change-transform">
          {isAquariumView ? (
            <AcquarioTropicale />
          ) : (
            <>
              <Hero />
              <HandmadeGallery />
              <div id="makers">
                <ArtisanSpotlight />
              </div>
              <Testimonials />
              <FaqSection />
              <Newsletter />
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Mobile Floating Bottom Dock */}
      <MobileBottomDock />

      {/* Back to Top & WhatsApp Stack */}
      <BackToTop />
    </div>
  )
}
