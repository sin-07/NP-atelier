"use client"

import { useMemo, useState, useRef, useEffect, useCallback, useDeferredValue } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Fish,
  Grid2X2,
  Heart,
  Info,
  LayoutGrid,
  Minus,
  MessageCircle,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Waves,
  X,
} from 'lucide-react'
import ProductCard from './ProductCard'
import { AtelierScriptText } from './BrandTypography'
import {
  aquariumCategories,
  aquariumCategoryGroups,
  craftCategories,
  categoryGroups,
  inspirationTiles,
  Product,
} from '../data/products'
import { useGsapReveal } from '../hooks/useGsapReveal'
import { useMarketplace } from '../context/MarketplaceContext'
import { useUIModals } from '../context/UIModalContext'
import { fallbackCraftImage } from '../utils/fallbackImage'
import { buildSingleProductWhatsAppMessage, sendWhatsAppOrder } from '../utils/whatsappOrder'
import { lockScroll, unlockScroll } from '../utils/scrollLock'

const BADGE_TAGS = [
  'All',
  'Trending',
  'New',
  'Atelier Signature',
  'Handmade',
  'Best Seller',
  'Under ₹1,500',
]

const MAKER_ARTICLES = [
  {
    title: 'Hand-Cast Silk Thread & Kundan Jewelry Craftsmanship',
    date: 'February 14, 2026',
    image: 'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052229/atelier_craft_marketplace/kundan-earrings.jpg',
    category: 'Artisan Jewelry',
  },
  {
    title: '10 Easy DIY Craft Ideas to Elevate Your Home Sanctuary',
    date: 'January 18, 2026',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=700&q=80',
    category: 'DIY Home Decor',
  },
  {
    title: 'The Art of Botanical UV Resin & Floral Preservation',
    date: 'May 12, 2026',
    image: 'https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=700&q=80',
    category: 'Resin Art Studio',
  },
]

export default function HandmadeGallery() {
  const { containerRef } = useGsapReveal({
    selector: '.gsap-gallery-section',
    stagger: 0.035,
    yOffset: 12,
    duration: 0.35,
  })
  const {
    products,
    branding,
    activeDepartment,
    setActiveDepartment,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setIsCartOpen,
    addReview,
  } = useMarketplace()
  const { openQuickView } = useUIModals()

  const [activeCategory, setActiveCategory] = useState('All')
  const [activeBadge, setActiveBadge] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [searchTerm, setSearchTerm] = useState('')
  const deferredSearchTerm = useDeferredValue(searchTerm)
  const [layoutMode, setLayoutMode] = useState('grid')

  // Smart Pagination & Load More States to prevent endless scrolling fatigue
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState<number | 'all'>(12)
  const [visibleCount, setVisibleCount] = useState(12)

  // Reset pagination whenever filters or search terms change
  useEffect(() => {
    setCurrentPage(1)
    setVisibleCount(12)
  }, [activeDepartment, activeCategory, activeBadge, searchTerm, sortBy])

  const hasActiveFilters =
    (activeCategory !== 'All' && activeCategory !== 'All Aquatics' && activeCategory !== 'All Crafts') ||
    activeBadge !== 'All' ||
    searchTerm.trim().length > 0

  const activeFilterCount =
    (activeCategory !== 'All' && activeCategory !== 'All Aquatics' && activeCategory !== 'All Crafts' ? 1 : 0) +
    (activeBadge !== 'All' ? 1 : 0) +
    (searchTerm.trim().length > 0 ? 1 : 0)

  const handleResetFilters = () => {
    setActiveCategory(
      activeDepartment === 'aquarium'
        ? 'All Aquatics'
        : activeDepartment === 'crafts'
        ? 'All Crafts'
        : 'All'
    )
    setActiveBadge('All')
    setSearchTerm('')
    setCurrentPage(1)
    setVisibleCount(12)
  }



  // Determine which showcase cards to show based strictly on crafts
  const currentCategoryGroups = useMemo(() => {
    return categoryGroups
  }, [])

  // Dynamic Category Pills based exclusively on craft categories
  const categoryPills = useMemo(() => {
    const dynamicCrafts = Array.from(
      new Set([
        ...craftCategories,
        ...products
          .filter(
            (p: Product) =>
              p.department === 'crafts' ||
              (!p.department && !aquariumCategories.includes(p.category))
          )
          .map((p: Product) => p.category)
          .filter(Boolean),
      ])
    )
    return ['All Crafts', ...dynamicCrafts]
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = deferredSearchTerm.trim().toLowerCase()

    let result = products.filter((product: Product) => {
      // Exclude ALL aquarium items - Crafts section ONLY
      const isAquarium =
        product.department === 'aquarium' ||
        aquariumCategories.includes(product.category) ||
        Boolean(product.aquaticSpecs)
      if (isAquarium) return false

      // Category filter
      let matchesCategory = true
      if (activeCategory !== 'All' && activeCategory !== 'All Crafts') {
        matchesCategory = product.category === activeCategory
      }

      // Badge / Tag filter
      let matchesBadge = true
      if (activeBadge.startsWith('Under')) {
        const priceNum = Number.parseFloat(String(product.price).replace(/[^0-9.]/g, '')) || 0
        matchesBadge = priceNum <= 1500
      } else if (activeBadge !== 'All') {
        matchesBadge = (product.badges || []).some(
          (b) => b.toLowerCase() === activeBadge.toLowerCase()
        )
      }

      // Search query
      const matchesSearch =
        query.length === 0 ||
        [product.title, product.category, product.description, ...(product.badges || [])]
          .join(' ')
          .toLowerCase()
          .includes(query)

      return matchesCategory && matchesBadge && matchesSearch
    })

    // Sorting
    if (sortBy === 'price-asc') {
      result.sort((a: Product, b: Product) => {
        const pA = Number.parseFloat(String(a.price).replace(/[^0-9.]/g, '')) || 0
        const pB = Number.parseFloat(String(b.price).replace(/[^0-9.]/g, '')) || 0
        return pA - pB
      })
    } else if (sortBy === 'price-desc') {
      result.sort((a: Product, b: Product) => {
        const pA = Number.parseFloat(String(a.price).replace(/[^0-9.]/g, '')) || 0
        const pB = Number.parseFloat(String(b.price).replace(/[^0-9.]/g, '')) || 0
        return pB - pA
      })
    } else if (sortBy === 'rating') {
      result.sort((a: Product, b: Product) => (b.rating || 4.8) - (a.rating || 4.8))
    }

    return result
  }, [activeDepartment, activeCategory, activeBadge, products, deferredSearchTerm, sortBy])

  // Pagination & progressive display metrics
  const totalItems = filteredProducts.length
  const totalPages = pageSize === 'all' ? 1 : Math.ceil(totalItems / (pageSize as number)) || 1

  const { displayedProducts, displayedEnd } = useMemo(() => {
    if (pageSize === 'all') {
      return {
        displayedProducts: filteredProducts,
        displayedEnd: totalItems,
      }
    }

    // If user clicked "Load More" from page 1, visibleCount tracks continuous loading
    if (visibleCount > (pageSize as number) && currentPage === 1) {
      const slice = filteredProducts.slice(0, visibleCount)
      return {
        displayedProducts: slice,
        displayedEnd: slice.length,
      }
    }

    const start = (currentPage - 1) * (pageSize as number)
    const end = Math.min(start + (pageSize as number), totalItems)
    const slice = filteredProducts.slice(start, end)
    return {
      displayedProducts: slice,
      displayedEnd: end,
    }
  }, [filteredProducts, pageSize, currentPage, visibleCount, totalItems])

  const scrollToCollection = () => {
    if (typeof window === 'undefined') return
    const el = document.getElementById('collection')
    if (el) {
      const topOffset = el.getBoundingClientRect().top + window.pageYOffset - 80
      window.scrollTo({ top: topOffset, behavior: 'smooth' })
    }
  }

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage)
    setVisibleCount(pageSize === 'all' ? totalItems : (pageSize as number))
    scrollToCollection()
  }

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(prev + 12, totalItems))
  }

  const handleWishlistToggle = useCallback(
    (id: string | number) => {
      toggleWishlist(id)
    },
    [toggleWishlist]
  )

  const handleQuickView = useCallback((prod: Product) => {
    openQuickView(prod)
  }, [openQuickView])

  const handleAddToCart = useCallback(
    (p: any, qty?: number) => {
      addToCart(p, qty)
    },
    [addToCart]
  )

  const handleBuyNow = useCallback(
    (p: any) => {
      addToCart(p, 1)
      setIsCartOpen(true)
    },
    [addToCart, setIsCartOpen]
  )

  return (
    <section id="collection" ref={containerRef} className="section-shell py-16 sm:py-24 scroll-mt-24">
      {/* Anchor for crafts */}
      <div id="crafts" className="relative -top-28 pointer-events-none" />

      <div className="space-y-12">
        {/* Section Header */}
        <div className="gsap-gallery-section mx-auto max-w-3xl text-center">
          <div className="section-eyebrow mb-3.5">
            <Sparkles className="h-3.5 w-3.5 text-[#7A5B32]" />
            <span>Artisan Crafts Atelier • Handcrafted Masterpieces</span>
          </div>
          <h2 className="heading-1">
            Artisan Crafts{' '}
            <AtelierScriptText className="text-[1.3em] text-[#141210] font-normal">
              Atelier
            </AtelierScriptText>
          </h2>
          <p className="body-lead mx-auto mt-4 max-w-2xl text-[#5C4D3C]">
            Explore genuine handcrafted jewelry, pressed floral resin, clean aromatherapy soy candles, studio ceramics, and creative kits sculpted with generational passion.
          </p>
        </div>

        {/* Visual Category Showcase Cards */}
        <div className="gsap-gallery-section grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
          {currentCategoryGroups.map((cat) => {
            const isSelected = activeCategory === cat.title
            return (
              <button
                key={cat.title}
                type="button"
                onClick={() => {
                  setActiveCategory(isSelected ? 'All' : cat.title)
                }}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border text-left transition duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-[#B68D52] ring-2 ring-[#D4AF78]/45 shadow-[0_12px_32px_rgba(109,87,56,0.16)] bg-gradient-to-b from-[#FAF6EF] via-[#FCF9F4] to-[#F3ECE1]'
                    : 'border-[#6D5738]/20 bg-gradient-to-b from-[#FCF9F4] via-[#FAF6EF] to-[#F4EDE2] hover:border-[#B68D52]/65 hover:shadow-[0_10px_28px_rgba(68,52,32,0.12)] hover:-translate-y-0.5'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE8DC]">
                  <img
                    src={cat.image}
                    alt={cat.title}
                    width={400}
                    height={250}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.src = fallbackCraftImage
                    }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className="absolute bottom-2 left-2.5 right-2.5 truncate font-tagline text-xs sm:text-sm font-bold text-[#F9F5EE]">
                    {cat.title}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 sm:p-3 bg-[#FCF9F4]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B32] truncate max-w-[120px]">
                    {cat.badge}
                  </span>
                  <span className="text-[10px] text-[#141210] font-bold shrink-0">
                    {isSelected ? 'Selected ✓' : 'Browse →'}
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* LUXURY COMMAND & FILTER SKELETON */}
        <div className="gsap-gallery-section relative rounded-[2rem] sm:rounded-[2.5rem] border border-[#6D5738]/20 bg-gradient-to-b from-[#FCF9F4] via-[#FAF6EF] to-[#F5EFE5] p-4 sm:p-6 lg:p-7 shadow-[0_18px_42px_rgba(68,52,32,0.08)] overflow-hidden">
          {/* Ambient luxury lighting accents */}
          <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#D4AF78]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-[#EDE4DD]/50 blur-3xl" />

          <div className="relative space-y-4 sm:space-y-5">
            {/* TIER 1: Search Console + Controls Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Precision Search Input */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5B32]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                  }}
                  placeholder="Search handmade jewelry, resin decor, DIY kits, keepsakes, artisan crafts..."
                  className="h-12 w-full rounded-2xl border border-[#6D5738]/25 bg-[#F5F0E8] pl-11 pr-24 text-xs sm:text-sm font-medium text-[#141210] placeholder:text-[#5C4D3C]/65 focus:border-[#B68D52] focus:ring-2 focus:ring-[#D4AF78]/30 focus:shadow-[0_0_24px_rgba(212,175,120,0.18)] shadow-[inset_0_1px_2px_rgba(68,52,32,0.08)] outline-none transition-all"
                />
                {searchTerm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('')
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 rounded-full bg-[#EFE8DC] border border-[#6D5738]/30 px-2.5 py-1 text-[10px] font-bold text-[#7A5B32] hover:bg-[#E5DCCD] transition"
                  >
                    <X className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                ) : (
                  <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4D3C] bg-[#EFE8DC] border border-[#6D5738]/25 rounded-lg px-2 py-0.5">
                    <span>
                      {filteredProducts.length} pieces{pageSize !== 'all' && totalPages > 1 ? ` • Pg ${currentPage}/${totalPages}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {/* Control Actions: Sort, Grid Mode & Reset */}
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
                {/* Sort Selector */}
                <div className="relative flex items-center rounded-2xl border border-[#6D5738]/25 bg-[#F5F0E8] px-3 py-2 text-xs font-bold text-[#141210] shadow-xs hover:border-[#B68D52] transition">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#7A5B32] mr-2 shrink-0" />
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value)
                    }}
                    className="bg-transparent font-bold text-[#141210] outline-none cursor-pointer pr-4 text-xs [&>option]:bg-[#FCF9F4] [&>option]:text-[#141210]"
                  >
                    <option value="featured">Featured Drops</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>

                {/* Layout Density Switcher */}
                <div className="flex items-center rounded-2xl border border-[#6D5738]/25 bg-[#F5F0E8] p-1 shadow-xs">
                  <button
                    type="button"
                    title="Standard View (Showcase Details)"
                    onClick={() => setLayoutMode('grid')}
                    className={`grid h-8 w-8 place-items-center rounded-xl transition cursor-pointer ${
                      layoutMode === 'grid'
                        ? 'bg-[#D4AF78] text-[#141210] shadow-sm font-bold'
                        : 'text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Compact View (Dense - Fits More, Less Scroll)"
                    onClick={() => setLayoutMode('masonry')}
                    className={`grid h-8 w-8 place-items-center rounded-xl transition cursor-pointer ${
                      layoutMode === 'masonry'
                        ? 'bg-[#D4AF78] text-[#141210] shadow-sm font-bold'
                        : 'text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <Grid2X2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Reset Filter Button if active */}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="flex items-center gap-1.5 rounded-2xl border border-rose-500/35 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset ({activeFilterCount})</span>
                  </button>
                )}
              </div>
            </div>

            {/* TIER 2: Curated Category Horizontal Rail */}
            <div className="space-y-2 border-t border-[#6D5738]/20 pt-3.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#7A5B32]">
                  Collections & Specialties
                </span>
                <span className="text-[10px] text-[#5C4D3C] hidden sm:inline">
                  Scroll horizontally to explore &rarr;
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-1 -mx-1 px-1">
                {categoryPills.map((cat) => {
                  const isActive =
                    activeCategory === cat ||
                    (cat === 'All Aquatics' && activeCategory === 'All Aquatics') ||
                    (cat === 'All Crafts' && activeCategory === 'All Crafts') ||
                    (cat === 'All' && activeCategory === 'All')
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat)
                      }}
                      className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-200 shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'text-[#141210]'
                          : 'border border-[#6D5738]/25 bg-[#F5F0E8] text-[#5C4D3C] hover:border-[#B68D52]/60 hover:text-[#141210] shadow-xs'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="categoryRailPill"
                          className="absolute inset-0 rounded-xl bg-[#D4AF78] border border-[#C69C5D] shadow-[0_4px_16px_rgba(182,141,82,0.25)]"
                          transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-1.5">
                        {isActive && <span className="h-1.5 w-1.5 rounded-full bg-[#141210] animate-pulse" />}
                        <span>{cat}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* TIER 3: Filter Attributes Rail */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-4 border-t border-[#6D5738]/20 pt-3 text-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-[#7A5B32] shrink-0">
                <Sparkles className="h-3 w-3 text-[#7A5B32]" />
                <span>Filter by:</span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth pb-1 flex-1">
                {BADGE_TAGS.map((tag) => {
                  const isSelected = activeBadge === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setActiveBadge(tag)
                      }}
                      className={`rounded-full px-3.5 py-1.5 font-bold transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-[#D4AF78] border border-[#C69C5D] text-[#141210] shadow-sm'
                          : 'border border-[#6D5738]/25 bg-[#F5F0E8] text-[#5C4D3C] hover:border-[#B68D52]/60 hover:text-[#141210]'
                      }`}
                    >
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-[#141210]" />}
                      <span>{tag}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Product Cards Display */}
        {filteredProducts.length === 0 ? (
          <div className="glass-card flex flex-col items-center justify-center p-12 text-center border border-[#6D5738]/20 bg-[#FCF9F4] rounded-2xl">
            <Package className="h-12 w-12 text-[#5C4D3C]" />
            <h3 className="mt-4 font-tagline text-2xl font-bold text-[#141210]">No Items Found</h3>
            <p className="mt-2 text-sm text-[#5C4D3C]">
              Try adjusting your category or filter selection.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn-primary mt-6 text-xs"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <>
            <div
              id="collection-browse"
              className={`grid transition-all duration-200 ${
                layoutMode === 'grid'
                  ? 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5'
                  : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3.5'
              }`}
            >
              {displayedProducts.map((prod: Product, idx: number) => (
                <ProductCard
                  key={prod.id}
                  product={prod}
                  priority={idx < 4}
                  isCompact={layoutMode === 'masonry'}
                  isWishlisted={isWishlisted(prod.id)}
                  onWishlistToggle={handleWishlistToggle}
                  onQuickView={handleQuickView}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                />
              ))}
            </div>

            {/* LUXURY PAGINATION & PROGRESSIVE DISCOVERY CONSOLE */}
            <div className="mt-8 pt-8 border-t border-[#6D5738]/20 flex flex-col items-center justify-center gap-5">
              {/* Progress Tracker */}
              <div className="flex flex-col items-center gap-2 text-center">
                <span className="text-xs font-bold text-[#5C4D3C]">
                  Showing <strong className="text-[#141210] font-extrabold">{displayedEnd}</strong> of{' '}
                  <strong className="text-[#141210] font-extrabold">{totalItems}</strong> creations
                </span>

                {/* Gold Gradient Progress Bar */}
                <div className="w-48 sm:w-64 h-1.5 rounded-full bg-[#E5DCCD] overflow-hidden shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-[#7A5B32] via-[#C69C5D] to-[#D4AF78] rounded-full transition-all duration-500 ease-out shadow-[0_0_8px_rgba(182,141,82,0.3)]"
                    style={{
                      width: `${Math.min(100, Math.round((displayedEnd / Math.max(1, totalItems)) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              {/* Action Buttons: Load More & Page Navigation */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                {displayedEnd < totalItems && (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    className="group inline-flex items-center gap-2 rounded-full bg-[#D4AF78] text-[#141210] hover:bg-[#E5C18A] border border-[#C69C5D]/60 px-6 py-2.5 text-xs font-bold shadow-md transition-all duration-200 active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#141210] group-hover:rotate-12 transition-transform" />
                    <span>Load More Creations (+{Math.min(12, totalItems - displayedEnd)})</span>
                  </button>
                )}

                {/* Page Numbered Navigator */}
                {totalPages > 1 && (
                  <div className="flex items-center gap-1 sm:gap-1.5 rounded-full border border-[#6D5738]/25 bg-[#FCF9F4] p-1 shadow-xs">
                    {/* Previous Button */}
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => handlePageChange(currentPage - 1)}
                      className={`grid h-8 w-8 place-items-center rounded-full transition ${
                        currentPage <= 1
                          ? 'opacity-35 cursor-not-allowed text-[#5C4D3C]'
                          : 'text-[#141210] hover:bg-[#EFE8DC] hover:text-[#7A5B32] cursor-pointer'
                      }`}
                      title="Previous Page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    {/* Page Numbers */}
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                      const isActive = pageNum === currentPage
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => handlePageChange(pageNum)}
                          className={`h-8 min-w-[32px] px-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[#D4AF78] text-[#141210] border border-[#C69C5D]/50 shadow-xs'
                              : 'text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC]'
                          }`}
                        >
                          {pageNum}
                        </button>
                      )
                    })}

                    {/* Next Button */}
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => handlePageChange(currentPage + 1)}
                      className={`grid h-8 w-8 place-items-center rounded-full transition ${
                        currentPage >= totalPages
                          ? 'opacity-35 cursor-not-allowed text-[#5C4D3C]'
                          : 'text-[#141210] hover:bg-[#EFE8DC] hover:text-[#7A5B32] cursor-pointer'
                      }`}
                      title="Next Page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Jump & View Density Options */}
              <div className="flex items-center gap-4 text-xs font-semibold text-[#5C4D3C]">
                <button
                  type="button"
                  onClick={scrollToCollection}
                  className="hover:text-[#141210] transition underline decoration-[#7A5B32]/50 underline-offset-4 cursor-pointer"
                >
                  ↑ Scroll to Top of Catalog
                </button>

                {pageSize !== 'all' && totalItems > 12 && (
                  <>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPageSize('all')
                        setVisibleCount(totalItems)
                      }}
                      className="hover:text-[#141210] transition underline decoration-[#7A5B32]/50 underline-offset-4 cursor-pointer"
                    >
                      View All ({totalItems})
                    </button>
                  </>
                )}

                {pageSize === 'all' && (
                  <>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPageSize(12)
                        setVisibleCount(12)
                        setCurrentPage(1)
                        scrollToCollection()
                      }}
                      className="hover:text-[#141210] transition underline decoration-[#7A5B32]/50 underline-offset-4 cursor-pointer"
                    >
                      Show in Pages (12 per view)
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* INSPIRATION & JOURNALS */}
        <section id="inspiration" className="gsap-gallery-section glass-card overflow-hidden p-6 sm:p-10 lg:p-12 border border-[#6D5738]/20 bg-gradient-to-b from-[#FCF9F4] via-[#FAF6EF] to-[#F5EFE5] rounded-3xl">
          <div className="text-center max-w-2xl mx-auto">
            <span className="section-eyebrow">
              <BookOpen className="h-3.5 w-3.5 text-[#7A5B32]" /> Maker & Aquarist Journals
            </span>
            <h3 className="mt-3 text-3xl sm:text-4xl text-[#141210] font-tagline font-semibold tracking-tight">
              Inspiration for Every Creator & Aquarist
            </h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5C4D3C]">
              Explore tactile textures, nature aquascaping guides, and artisanal craft tutorials from our creative collective.
            </p>
          </div>

          {/* 3 Editorial Cards */}
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {MAKER_ARTICLES.map((article, i) => (
              <div
                key={i}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#6D5738]/20 bg-[#FCF9F4] p-4 transition-[border-color,box-shadow] duration-200 ease-out hover:border-[#B68D52]/70 hover:shadow-[0_12px_28px_rgba(68,52,32,0.12)]"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#EFE8DC]">
                    <img
                      src={article.image}
                      alt={article.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-[#141210]/85 border border-[#D4AF78]/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E5C18A] shadow-sm">
                      {article.category}
                    </span>
                  </div>
                  <div className="mt-4 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-[#5C4D3C]">
                      {article.date}
                    </p>
                    <h4 className="font-tagline text-xl font-bold leading-snug text-[#141210] transition group-hover:text-[#7A5B32]">
                      {article.title}
                    </h4>
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[#6D5738]/20 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7A5B32] flex items-center gap-1 group-hover:underline">
                    Read Journal <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Tactile Studio Moodboard preview tiles */}
          <div className="mt-8 pt-8 border-t border-[#6D5738]/20">
            <p className="text-xs font-bold uppercase tracking-widest text-[#5C4D3C] text-center mb-4">
              Tactile Studio & Living Water Moodboard
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {inspirationTiles.slice(0, 6).map((tile) => (
                <div
                  key={tile.title}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-[#6D5738]/20 bg-[#EFE8DC]"
                >
                  <img
                    src={tile.image}
                    alt={tile.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = fallbackCraftImage
                    }}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-2">
                    <span className="text-[10px] font-bold text-[#F9F5EE] truncate">{tile.title}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </section>
  )
}
