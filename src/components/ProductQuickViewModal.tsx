"use client"

import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Star,
  Minus,
  Plus,
  Heart,
  ShieldCheck,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Maximize2,
} from 'lucide-react'
import { WhatsAppIcon } from './Icons'
import FullscreenPhotoLightbox from './FullscreenPhotoLightbox'
import AtelierSelect from './AtelierSelect'
import { useUIModals } from '../context/UIModalContext'
import { useMarketplace } from '../context/MarketplaceContext'
import { fallbackCraftImage, fallbackAquariumImage } from '../utils/fallbackImage'

export default function ProductQuickViewModal() {
  const { quickViewProduct, closeQuickView, setIsAuthOpen, setIsCheckoutOpen } = useUIModals()
  const { addToCart, toggleWishlist, isWishlisted, branding, addReview, user, showToast } = useMarketplace()

  const [mounted, setMounted] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'materials' | 'reviews'>('details')
  const [reviewName, setReviewName] = useState('')
  const [reviewComment, setReviewComment] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewSubmitted, setReviewSubmitted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Reset internal state whenever a new product is selected
  useEffect(() => {
    if (quickViewProduct) {
      setQuantity(1)
      setActiveImageIndex(0)
      setIsLightboxOpen(false)
      setActiveTab('details')
      setReviewName('')
      setReviewComment('')
      setReviewRating(5)
      setReviewSubmitted(false)
    }
  }, [quickViewProduct])

  // ESC closes fullscreen lightbox first, otherwise closes QuickView modal
  useEffect(() => {
    if (!quickViewProduct) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLightboxOpen) {
        closeQuickView()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [quickViewProduct, isLightboxOpen, closeQuickView])

  // Body scroll lock while modal is open
  useEffect(() => {
    if (!quickViewProduct) return

    const scrollY = window.scrollY
    const originalOverflow = document.body.style.overflow
    const originalPosition = document.body.style.position
    const originalTop = document.body.style.top
    const originalWidth = document.body.style.width

    document.body.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollY}px`
    document.body.style.width = '100%'

    return () => {
      document.body.style.overflow = originalOverflow
      document.body.style.position = originalPosition
      document.body.style.top = originalTop
      document.body.style.width = originalWidth
      window.scrollTo(0, scrollY)
    }
  }, [quickViewProduct])

  if (!mounted) return null

  const isAquarium = Boolean(
    quickViewProduct?.department === 'aquarium' ||
    (quickViewProduct?.department !== 'crafts' &&
      (quickViewProduct?.category?.toLowerCase().includes('aquarium') ||
        quickViewProduct?.category?.toLowerCase().includes('fish')))
  )

  const fallbackImg = isAquarium ? fallbackAquariumImage : fallbackCraftImage

  const curr = branding?.currency || '₹'
  const rawPriceStr = quickViewProduct?.price != null ? String(quickViewProduct.price).trim() : '999'
  const numericVal = parseFloat(rawPriceStr.replace(/[^0-9.]/g, ''))
  const formattedPrice = !isNaN(numericVal)
    ? `${curr}${numericVal.toLocaleString('en-IN')}`
    : rawPriceStr.startsWith(curr)
      ? rawPriceStr
      : `${curr}${rawPriceStr}`

  const rawOrig = (quickViewProduct as any)?.originalPrice
  const origNumericVal = rawOrig != null ? parseFloat(String(rawOrig).replace(/[^0-9.]/g, '')) : null
  const formattedOriginalPrice =
    origNumericVal && !isNaN(origNumericVal)
      ? `${curr}${origNumericVal.toLocaleString('en-IN')}`
      : rawOrig != null
        ? String(rawOrig).startsWith(curr)
          ? String(rawOrig)
          : `${curr}${rawOrig}`
        : null

  const discountPercent =
    origNumericVal && numericVal && origNumericVal > numericVal
      ? Math.round(((origNumericVal - numericVal) / origNumericVal) * 100)
      : null

  const handleWhatsAppOrder = async (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (!quickViewProduct) return

    const isSignedIn = Boolean(user && user.email && user.email !== 'patron@npatelier.in')
    if (!isSignedIn) {
      if (showToast) {
        showToast({
          title: 'Sign In Required',
          message: 'Please sign in first to place an order on WhatsApp.',
          type: 'info',
        })
      }
      closeQuickView()
      setIsAuthOpen(true)
      return
    }

    // Add item to bag and open CheckoutModal so order & email only happen after user confirms!
    addToCart(quickViewProduct, quantity)
    closeQuickView()
    setIsCheckoutOpen(true)
  }

  const handlePostReview = (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewName.trim() || !quickViewProduct) return

    const targetId = quickViewProduct.id ?? quickViewProduct._id
    addReview?.(targetId, {
      name: reviewName.trim(),
      rating: reviewRating,
      comment: reviewComment.trim(),
    })

    setReviewSubmitted(true)
    setReviewComment('')
  }

  const targetId = quickViewProduct?.id ?? quickViewProduct?._id
  const isSaved = targetId ? isWishlisted(targetId) : false

  const galleryImages = Array.from(
    new Set(
      [
        quickViewProduct?.image,
        ...(Array.isArray(quickViewProduct?.images) ? quickViewProduct.images : []),
      ]
        .map((u) => String(u || '').trim())
        .filter(Boolean)
    )
  ).slice(0, 5)
  const safeImageIdx = Math.min(activeImageIndex, Math.max(0, galleryImages.length - 1))
  const currentMainImage = galleryImages[safeImageIdx] || fallbackImg

  return (
    <>
      {createPortal(
        <AnimatePresence>
      {quickViewProduct && (
        <motion.div
          key="quick-view-backdrop"
          className="fixed inset-0 z-[200] flex items-center justify-center bg-[#141210]/65 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto overscroll-contain"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={closeQuickView}
        >
          <motion.div
            key="quick-view-card"
            className="relative my-auto w-full max-w-3xl max-h-[90vh] overflow-y-auto sidebar-scroller rounded-[2rem] bg-[#FCF9F4] border border-[#6D5738]/30 shadow-[0_25px_60px_rgba(44,34,20,0.35)] transform-gpu will-change-transform touch-auto overscroll-contain"
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              aria-label="Close product details"
              onClick={closeQuickView}
              className="absolute right-3.5 top-3.5 z-20 grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full border border-[#6D5738]/30 bg-[#EFE8DC] text-[#141210] shadow-sm transition hover:bg-[#E5DCCD] hover:border-[#B68D52] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
              {/* Product Image Gallery Side (1–5 Photos, Tap to Open Full Photo) */}
              <div className="flex flex-col bg-[#EDE4DD] rounded-t-[2rem] lg:rounded-tr-none lg:rounded-l-[2rem] overflow-hidden">
                <div
                  onClick={() => setIsLightboxOpen(true)}
                  className="group/photo relative flex-1 min-h-[240px] max-h-[300px] sm:max-h-none sm:min-h-[340px] lg:min-h-[420px] flex items-center justify-center bg-[#EFE8DF] p-2 sm:p-3 overflow-hidden cursor-zoom-in"
                >
                  <img
                    src={currentMainImage}
                    alt={`${quickViewProduct.title} - photo ${safeImageIdx + 1}`}
                    onError={(e) => {
                      e.currentTarget.src = fallbackImg
                    }}
                    className="max-h-full max-w-full w-full h-full object-contain rounded-xl transition-transform duration-300 group-hover/photo:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

                  {/* Badges */}
                  <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-1.5 max-w-[78%] pointer-events-none">
                    {(quickViewProduct.badges || [isAquarium ? 'Curated Aquatics' : 'Artisan Craft']).map((b: string) => (
                      <span
                        key={b}
                        className="rounded-full bg-[#141210]/90 border border-[#D4AF78]/50 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#E5C18A] shadow-sm"
                      >
                        {b}
                      </span>
                    ))}
                  </div>

                  {/* Carousel Prev / Next Arrows when > 1 image */}
                  {galleryImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveImageIndex((prev) =>
                            prev <= 0 ? galleryImages.length - 1 : prev - 1
                          )
                        }}
                        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 grid h-8 w-8 place-items-center rounded-full bg-[#141210]/75 text-[#FCF9F4] hover:bg-[#141210] transition cursor-pointer shadow-md"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next photo"
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveImageIndex((prev) =>
                            prev >= galleryImages.length - 1 ? 0 : prev + 1
                          )
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 grid h-8 w-8 place-items-center rounded-full bg-[#141210]/75 text-[#FCF9F4] hover:bg-[#141210] transition cursor-pointer shadow-md"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {/* Full-screen expand pill & photo counter */}
                  <button
                    type="button"
                    aria-label="Open whole photo in full screen"
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsLightboxOpen(true)
                    }}
                    className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#141210]/85 border border-[#D4AF78]/40 px-2.5 py-1 text-[10px] font-bold text-[#FCF9F4] shadow-md hover:bg-[#141210] hover:border-[#D4AF78] transition cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3 text-[#E5C18A]" />
                    <span>
                      {galleryImages.length > 1
                        ? `Full View • ${safeImageIdx + 1}/${galleryImages.length}`
                        : 'Full View'}
                    </span>
                  </button>

                  {/* Stock status badge */}
                  <div className="absolute bottom-3.5 left-3.5 pointer-events-none">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141210]/90 border border-emerald-400/50 text-emerald-300 px-3 py-1 text-[10px] font-bold shadow-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{quickViewProduct.stock ? `${quickViewProduct.stock} in stock` : 'In Stock • Ready to Dispatch'}</span>
                    </span>
                  </div>
                </div>

                {/* Clickable Thumbnail Strip when product has 2–5 images */}
                {galleryImages.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto bg-[#F5F0E8] px-3.5 py-2.5 border-t border-[#6D5738]/20">
                    {galleryImages.map((imgUrl, idx) => {
                      const isActive = idx === safeImageIdx
                      return (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                            isActive
                              ? 'border-[#8C6834] ring-2 ring-[#D4AF78]/50 scale-105'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${quickViewProduct.title} thumbnail ${idx + 1}`}
                            onError={(e) => {
                              e.currentTarget.src = fallbackImg
                            }}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Details & Interactive Tabs */}
              <div className="flex flex-col justify-between p-4 sm:p-6 lg:p-7">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-[#7A5B32]">
                      {quickViewProduct.category}
                    </span>
                    {isAquarium && (
                      <span className="rounded-full bg-[#EFE8DC] border border-[#6D5738]/25 px-2 py-0.5 text-[9px] font-bold text-[#7A5B32]">
                        Living Waters Specimen
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1 font-tagline text-xl sm:text-2xl lg:text-3xl font-bold text-[#141210] leading-snug">
                    {quickViewProduct.title}
                  </h3>

                  {/* Price and Rating Row */}
                  <div className="mt-3 flex items-center justify-between border-b border-[#6D5738]/20 pb-3.5">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl sm:text-2xl font-extrabold text-[#141210]">
                        {formattedPrice}
                      </span>
                      {formattedOriginalPrice && (
                        <span className="text-xs line-through text-[#75624C] font-medium">
                          {formattedOriginalPrice}
                        </span>
                      )}
                      {discountPercent && (
                        <span className="rounded-full bg-[#D4AF78] px-2 py-0.5 text-[9px] font-black text-[#141210]">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-[#B68D52] text-[#B68D52]" />
                      <span className="text-sm font-bold text-[#141210]">
                        {quickViewProduct.rating ?? '4.9'}
                      </span>
                      <span className="text-xs text-[#5C4D3C]">
                        ({quickViewProduct.reviews ?? 48})
                      </span>
                    </div>
                  </div>

                  {/* Interactive Tabs */}
                  <div className="mt-3 flex border-b border-[#6D5738]/20 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'details', label: 'Story & Description' },
                      isAquarium && quickViewProduct.aquaticSpecs
                        ? { id: 'specs', label: 'Aquatic Parameters' }
                        : { id: 'materials', label: 'Artisan Materials' },
                      { id: 'reviews', label: 'Customer Reviews' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`border-b-2 px-3 py-2 text-xs font-bold transition whitespace-nowrap cursor-pointer ${activeTab === tab.id
                          ? 'border-[#7A5B32] text-[#7A5B32]'
                          : 'border-transparent text-[#5C4D3C] hover:text-[#141210]'
                          }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab Content */}
                  <div className="mt-3.5 min-h-[110px] text-xs leading-relaxed text-[#5C4D3C]">
                    {activeTab === 'details' && (
                      <div className="space-y-3">
                        <p>{quickViewProduct.description || 'Carefully handcrafted with utmost precision and authentic materials, designed to bring timeless luxury into your everyday life.'}</p>
                        {isAquarium && (
                          <div className="flex items-center gap-2 rounded-xl bg-[#F5F0E8] border border-[#6D5738]/25 p-2.5 text-[#141210] font-semibold">
                            <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                            <span>Live Arrival Guarantee: Oxygenated specimen bagging + climate-controlled thermal transit packaging.</span>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'specs' && isAquarium && quickViewProduct.aquaticSpecs && (
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {quickViewProduct.aquaticSpecs.waterType && (
                          <div className="rounded-xl bg-[#F5F0E8] border border-[#6D5738]/20 p-2.5">
                            <span className="text-[10px] font-bold text-[#5C4D3C] uppercase block">Water Type</span>
                            <span className="font-bold text-[#141210]">{quickViewProduct.aquaticSpecs.waterType}</span>
                          </div>
                        )}
                        {quickViewProduct.aquaticSpecs.careLevel && (
                          <div className="rounded-xl bg-[#F5F0E8] border border-[#6D5738]/20 p-2.5">
                            <span className="text-[10px] font-bold text-[#5C4D3C] uppercase block">Care Level</span>
                            <span className="font-bold text-[#141210]">{quickViewProduct.aquaticSpecs.careLevel}</span>
                          </div>
                        )}
                        {quickViewProduct.aquaticSpecs.temperament && (
                          <div className="rounded-xl bg-[#F5F0E8] border border-[#6D5738]/20 p-2.5">
                            <span className="text-[10px] font-bold text-[#5C4D3C] uppercase block">Temperament</span>
                            <span className="font-bold text-[#141210]">{quickViewProduct.aquaticSpecs.temperament}</span>
                          </div>
                        )}
                        {quickViewProduct.aquaticSpecs.tankSize && (
                          <div className="rounded-xl bg-[#F5F0E8] border border-[#6D5738]/20 p-2.5">
                            <span className="text-[10px] font-bold text-[#5C4D3C] uppercase block">Minimum Tank</span>
                            <span className="font-bold text-[#141210]">{quickViewProduct.aquaticSpecs.tankSize}</span>
                          </div>
                        )}
                        {quickViewProduct.aquaticSpecs.diet && (
                          <div className="col-span-2 rounded-xl bg-[#F5F0E8] border border-[#6D5738]/20 p-2.5">
                            <span className="text-[10px] font-bold text-[#5C4D3C] uppercase block">Diet / Nutrition</span>
                            <span className="font-bold text-[#141210]">{quickViewProduct.aquaticSpecs.diet}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'materials' && (
                      <ul className="space-y-1.5 list-disc pl-4 text-xs text-[#5C4D3C]">
                        <li>Handcrafted with studio-grade natural resins, organic soy waxes, and pure silk threads.</li>
                        <li>100% genuine pressed wild botanicals sealed with crystal clarity.</li>
                        <li>Recyclable, plastic-free boutique packaging and personalized gift notes.</li>
                        <li>Direct artisan dispatch from Patna creative studio.</li>
                      </ul>
                    )}

                    {activeTab === 'reviews' && (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-[#6D5738]/20 bg-[#F5F0E8] p-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#141210]">Verified Buyer</span>
                            <div className="flex text-[#B68D52]">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star key={i} className="h-3 w-3 fill-[#B68D52]" />
                              ))}
                            </div>
                          </div>
                          <p className="mt-1 text-xs text-[#5C4D3C]">
                            "Outstanding craftsmanship and finish! Exceeded expectations in every detail."
                          </p>
                        </div>

                        {reviewSubmitted ? (
                          <div className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-3 text-center text-xs font-bold text-emerald-800">
                            ✨ Thank you! Your review has been submitted for this product.
                          </div>
                        ) : (
                          <form onSubmit={handlePostReview} className="space-y-2 rounded-xl border border-[#6D5738]/20 bg-[#F5F0E8] p-3">
                            <p className="text-xs font-bold text-[#141210]">Leave a Review</p>
                            <div className="flex gap-2">
                              <input
                                required
                                value={reviewName}
                                onChange={(e) => setReviewName(e.target.value)}
                                placeholder="Your Name"
                                className="h-8 flex-1 rounded-lg border border-[#6D5738]/30 bg-[#FCF9F4] px-2.5 text-xs text-[#141210] placeholder:text-[#5C4D3C]/50 outline-none focus:border-[#B68D52]"
                              />
                              <AtelierSelect
                                value={String(reviewRating)}
                                onChange={(val) => setReviewRating(Number(val))}
                                size="xs"
                                ariaLabel="Review rating"
                                className="min-w-[148px] bg-[#FCF9F4]"
                                options={[
                                  { value: '5', label: '5 Stars (Excellent)' },
                                  { value: '4', label: '4 Stars (Very Good)' },
                                  { value: '3', label: '3 Stars (Average)' },
                                  { value: '2', label: '2 Stars (Fair)' },
                                  { value: '1', label: '1 Star (Needs Work)' },
                                ]}
                              />
                            </div>
                            <input
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="Write your review notes..."
                              className="h-8 w-full rounded-lg border border-[#6D5738]/30 bg-[#FCF9F4] px-2.5 text-xs text-[#141210] placeholder:text-[#5C4D3C]/50 outline-none focus:border-[#B68D52]"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-[#D4AF78] px-3 py-1 text-xs font-bold text-[#141210] transition hover:bg-[#E5C18A] shadow-sm cursor-pointer"
                            >
                              Submit Review
                            </button>
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Quantity Stepper & Actions */}
                <div className="mt-5 border-t border-[#6D5738]/20 pt-4 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    {/* Quantity Stepper */}
                    <div className="flex items-center gap-2 rounded-full border border-[#6D5738]/30 bg-[#F5F0E8] px-3 py-1.5 shadow-xs">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="grid h-6 w-6 place-items-center rounded-full bg-[#EFE8DC] text-[#7A5B32] transition hover:bg-[#E5DCCD] cursor-pointer"
                      >
                        <Minus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-extrabold text-[#141210]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity((q) => q + 1)}
                        className="grid h-6 w-6 place-items-center rounded-full bg-[#EFE8DC] text-[#7A5B32] transition hover:bg-[#E5DCCD] cursor-pointer"
                      >
                        <Plus className="h-3 w-3 stroke-[2.5]" />
                      </button>
                    </div>

                    {/* Add to Bag Button */}
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(quickViewProduct, quantity)
                        closeQuickView()
                      }}
                      className="flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF78] via-[#ECC872] to-[#D4AF78] hover:brightness-105 border border-[#F5DC9A]/60 text-[#141210] font-extrabold text-xs shadow-sm cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <ShoppingBag className="h-4 w-4 stroke-[2.2]" />
                      <span>Add {quantity > 1 ? `${quantity} items` : ''} to Bag</span>
                    </button>

                    {/* Wishlist Button */}
                    <button
                      type="button"
                      aria-label="Save to wishlist"
                      onClick={() => toggleWishlist(targetId)}
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#6D5738]/30 bg-[#F5F0E8] text-[#141210] transition cursor-pointer active:scale-95 ${isSaved ? 'border-rose-400 text-rose-500' : 'hover:border-[#B68D52]'
                        }`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  </div>

                  {/* Direct WhatsApp Order Button */}
                  <button
                    type="button"
                    onClick={handleWhatsAppOrder}
                    className="w-full h-10 rounded-full border border-emerald-500 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer transition-all duration-200 active:scale-[0.98] inline-flex items-center justify-center gap-2 group/wa"
                  >
                    <WhatsAppIcon className="h-4 w-4 text-white group-hover/wa:scale-110 transition-transform shrink-0" />
                    <span>Order on WhatsApp (Photo & Details Attached)</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
        </AnimatePresence>,
        document.body
      )}

      <FullscreenPhotoLightbox
        isOpen={isLightboxOpen && Boolean(quickViewProduct)}
        images={galleryImages.length > 0 ? galleryImages : [fallbackImg]}
        initialIndex={safeImageIdx}
        title={quickViewProduct?.title || 'Product Photo'}
        fallbackImage={fallbackImg}
        onClose={() => setIsLightboxOpen(false)}
        onIndexChange={(idx) => setActiveImageIndex(idx)}
      />
    </>
  )
}
