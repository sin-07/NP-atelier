"use client"

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react'

export interface FullscreenPhotoLightboxProps {
  isOpen: boolean
  images: string[]
  initialIndex: number
  title: string
  fallbackImage: string
  onClose: () => void
  onIndexChange?: (index: number) => void
}

const MIN_ZOOM = 1
const MAX_ZOOM = 3
const ZOOM_STEP = 0.75

export default function FullscreenPhotoLightbox({
  isOpen,
  images,
  initialIndex,
  title,
  fallbackImage,
  onClose,
  onIndexChange,
}: FullscreenPhotoLightboxProps) {
  const [mounted, setMounted] = useState(false)
  const [currentIdx, setCurrentIdx] = useState(initialIndex)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null)
  const didDragRef = useRef(false)
  const swipeStartXRef = useRef<number | null>(null)
  const thumbStripRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Sync active index and reset zoom whenever opened
  useEffect(() => {
    if (isOpen) {
      const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1)))
      setCurrentIdx(clamped)
      setZoom(1)
      setPan({ x: 0, y: 0 })
    }
  }, [isOpen, initialIndex, images.length])

  // Keep active thumbnail centered in the bottom strip
  useEffect(() => {
    if (!isOpen || !thumbStripRef.current) return
    const activeThumb = thumbStripRef.current.children[currentIdx] as HTMLElement | undefined
    activeThumb?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [currentIdx, isOpen])

  const resetZoom = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  const selectIndex = useCallback(
    (next: number) => {
      if (images.length === 0) return
      const normalized = ((next % images.length) + images.length) % images.length
      setCurrentIdx(normalized)
      resetZoom()
      onIndexChange?.(normalized)
    },
    [images.length, onIndexChange, resetZoom]
  )

  const handlePrev = useCallback(() => {
    selectIndex(currentIdx - 1)
  }, [currentIdx, selectIndex])

  const handleNext = useCallback(() => {
    selectIndex(currentIdx + 1)
  }, [currentIdx, selectIndex])

  const handleZoomIn = useCallback(() => {
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2)))
      if (next <= 1) setPan({ x: 0, y: 0 })
      return next
    })
  }, [])

  const toggleTapZoom = useCallback(() => {
    if (zoom > 1.05) {
      resetZoom()
    } else {
      setZoom(2)
      setPan({ x: 0, y: 0 })
    }
  }, [zoom, resetZoom])

  // Keyboard navigation inside fullscreen photo viewer
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        e.stopPropagation()
        onClose()
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        e.preventDefault()
        handlePrev()
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        e.preventDefault()
        handleNext()
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        handleZoomIn()
      } else if (e.key === '-') {
        e.preventDefault()
        handleZoomOut()
      } else if (e.key === '0') {
        e.preventDefault()
        resetZoom()
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen, images.length, onClose, handlePrev, handleNext, handleZoomIn, handleZoomOut, resetZoom])

  if (!mounted || images.length === 0) return null

  const activeSrc = images[Math.min(currentIdx, images.length - 1)] || fallbackImage

  const handlePointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (zoom <= 1) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
    didDragRef.current = false
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!isDragging || !dragStartRef.current) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true
    }
    const maxOffset = Math.max(120, (zoom - 1) * 320)
    setPan({
      x: Math.max(-maxOffset, Math.min(maxOffset, dragStartRef.current.panX + dx)),
      y: Math.max(-maxOffset, Math.min(maxOffset, dragStartRef.current.panY + dy)),
    })
  }

  const handlePointerUp = () => {
    setIsDragging(false)
    dragStartRef.current = null
  }

  const handleImageClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (didDragRef.current) {
      didDragRef.current = false
      return
    }
    toggleTapZoom()
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation()
    if (e.deltaY < 0) {
      handleZoomIn()
    } else if (e.deltaY > 0) {
      handleZoomOut()
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom > 1 || e.touches.length !== 1) return
    swipeStartXRef.current = e.touches[0].clientX
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoom > 1 || swipeStartXRef.current === null || e.changedTouches.length !== 1) return
    const deltaX = e.changedTouches[0].clientX - swipeStartXRef.current
    swipeStartXRef.current = null
    if (images.length > 1 && Math.abs(deltaX) > 48) {
      if (deltaX < 0) handleNext()
      else handlePrev()
    }
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="fullscreen-photo-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Full size view of ${title}`}
          className="fixed inset-0 z-[350] flex flex-col bg-[#0F0E0D]/96 backdrop-blur-md select-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={onClose}
        >
          {/* Top Flipkart-style Toolbar */}
          <div
            className="relative z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#141210]/85 px-3 py-2.5 sm:px-6 sm:py-3 text-[#FAF7F2]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Back to product details"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-[#FAF7F2] transition hover:bg-white/20 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-xs sm:text-sm font-semibold text-[#FAF7F2]">
                  {title}
                </p>
                <p className="text-[10.5px] text-[#D4AF78] font-medium">
                  Photo {currentIdx + 1} of {images.length} • {Math.round(zoom * 100)}% Zoom
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-white/15 bg-white/10 text-[#FAF7F2] transition hover:bg-white/20 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleTapZoom}
                aria-label="Toggle zoom level"
                className="hidden sm:inline-flex items-center justify-center rounded-full border border-white/15 bg-white/10 px-3 h-9 text-xs font-bold text-[#FAF7F2] hover:bg-white/20 transition cursor-pointer min-w-[54px]"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-white/15 bg-white/10 text-[#FAF7F2] transition hover:bg-white/20 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={resetZoom}
                  aria-label="Reset zoom"
                  className="grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-[#D4AF78]/45 bg-[#D4AF78]/20 text-[#F2D5A5] transition hover:bg-[#D4AF78]/30 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close full photo view"
                className="ml-1 grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-white/20 bg-white/15 text-white transition hover:bg-white/25 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Main Full-Screen Whole-Photo Stage */}
          <div
            className="relative flex-1 min-h-0 flex items-center justify-center p-3 sm:p-6 overflow-hidden"
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Prev / Next Navigation Buttons */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={(e) => {
                    e.stopPropagation()
                    handlePrev()
                  }}
                  className="absolute left-2.5 sm:left-5 top-1/2 -translate-y-1/2 z-20 grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-full border border-white/20 bg-[#141210]/80 text-white shadow-lg transition hover:bg-[#141210] hover:border-[#D4AF78] cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleNext()
                  }}
                  className="absolute right-2.5 sm:right-5 top-1/2 -translate-y-1/2 z-20 grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-full border border-white/20 bg-[#141210]/80 text-white shadow-lg transition hover:bg-[#141210] hover:border-[#D4AF78] cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

            <motion.div
              key={activeSrc}
              initial={{ opacity: 0.65 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="flex h-full w-full items-center justify-center"
            >
              <img
                src={activeSrc}
                alt={`${title} - full view ${currentIdx + 1}`}
                draggable={false}
                onClick={handleImageClick}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onError={(e) => {
                  e.currentTarget.src = fallbackImage
                }}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`max-h-full max-w-full object-contain rounded-lg shadow-2xl ${
                  zoom > 1
                    ? isDragging
                      ? 'cursor-grabbing touch-none'
                      : 'cursor-grab touch-none'
                    : 'cursor-zoom-in'
                }`}
              />
            </motion.div>

            {/* Subtle zoom/swipe cue pill */}
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/65 border border-white/15 px-3 py-1 text-[10.5px] font-medium text-white/85 whitespace-nowrap">
              {zoom > 1
                ? 'Drag to pan • Tap photo to reset'
                : images.length > 1
                  ? 'Tap photo to zoom • Swipe or use arrows'
                  : 'Tap photo to zoom'}
            </div>
          </div>

          {/* Bottom Flipkart-style Thumbnail Strip */}
          {images.length > 1 && (
            <div
              className="relative z-20 border-t border-white/10 bg-[#141210]/90 px-4 py-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                ref={thumbStripRef}
                className="mx-auto flex max-w-2xl items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar py-0.5"
              >
                {images.map((imgUrl, idx) => {
                  const isActive = idx === currentIdx
                  return (
                    <button
                      key={`fs-thumb-${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => selectIndex(idx)}
                      aria-label={`View full photo ${idx + 1}`}
                      className={`relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer bg-[#1F1C18] ${
                        isActive
                          ? 'border-[#D4AF78] ring-2 ring-[#D4AF78]/40 scale-105 opacity-100'
                          : 'border-white/15 opacity-60 hover:opacity-95'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${title} thumbnail ${idx + 1}`}
                        onError={(e) => {
                          e.currentTarget.src = fallbackImage
                        }}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
