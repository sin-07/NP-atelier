"use client"

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUp } from 'lucide-react'
import { useMarketplace } from '../context/MarketplaceContext'

export default function BackToTop() {
  const { isAquaticTheme } = useMarketplace()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    let ticking = false
    const toggleVisibility = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const shouldShow = window.scrollY > 320
          setIsVisible((prev) => (prev !== shouldShow ? shouldShow : prev))
          ticking = false
        })
        ticking = true
      }
    }

    window.addEventListener('scroll', toggleVisibility, { passive: true })
    return () => window.removeEventListener('scroll', toggleVisibility)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-3 sm:right-6 z-30 flex flex-col items-end gap-2.5 pointer-events-none">
      <AnimatePresence>
        {isVisible && (
          <motion.button
            type="button"
            aria-label="Back to top"
            onClick={scrollToTop}
            initial={{ opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 12 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`pointer-events-auto flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border transition-colors duration-150 cursor-pointer transform-gpu ${
              isAquaticTheme
                ? 'border-sky-300/80 bg-white/95 text-[#0369A1] shadow-[0_6px_20px_rgba(3,105,161,0.18)] hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700'
                : 'border-[#D4AF77]/50 bg-gradient-to-br from-[#1A140B] to-[#0D0A05] text-[#F2D785] shadow-[0_4px_20px_rgba(212,175,55,0.35)] hover:border-[#D4AF77] hover:bg-[#2A1E0E] hover:text-[#FFF5D1] hover:shadow-[0_4px_25px_rgba(212,175,55,0.55)]'
            }`}
          >
            <ArrowUp className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
