"use client"

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from 'react'
import { usePathname } from 'next/navigation'
import {
  aquariumCategories,
  craftCategories,
  Product,
} from '../data/products'
import { getSavedShippingAddress, saveShippingAddress } from '../utils/addressStorage'
import { AQUARIUM_THEME_META_COLOR, CRAFTS_THEME_META_COLOR } from '../utils/worldTheme'
import { useModalDispatch } from './UIModalContext'
import {
  DEFAULT_GOOGLE_REVIEWS,
  GoogleReviewsConfig,
  withDefaultGoogleReviews,
} from '../lib/googleReviews'

export interface BrandingSettings {
  siteName: string
  tagline: string
  logoType: 'icon' | 'image' | 'both'
  logoText: string
  logoImageUrl: string
  announcementText: string
  contactEmail: string
  contactPhone: string
  currency: string
  upiId?: string
  upiPayeeName?: string
  googleReviews?: GoogleReviewsConfig
}

export const DEFAULT_BRANDING: BrandingSettings = {
  siteName: 'NP Atelier',
  tagline: 'Luxury Crafts & Exotic Aquatics',
  logoType: 'both',
  logoText: 'NP',
  logoImageUrl: 'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796108780/atelier_craft_marketplace/np-atelier-logo.jpg',
  announcementText: 'Handcrafted Artisan Drops & Exotic Aquatics Live • Code ATELIER10 for 10% off',
  contactEmail: 'npatelierindia@gmail.com',
  contactPhone: '+91 93412 97124',
  currency: '₹',
  upiId: '',
  upiPayeeName: 'NP Atelier',
  googleReviews: DEFAULT_GOOGLE_REVIEWS,
}

export interface GlobalLoaderState {
  isOpen: boolean
  mode: 'signin' | 'signout' | 'page_switch' | 'admin_signin' | 'admin_signout' | 'custom'
  title?: string
  subtitle?: string
  durationMs?: number
  onComplete?: () => void
}

export type RegionKey = 'north' | 'south' | 'east' | 'west'

export interface DeliveryRegionConfig {
  id: RegionKey
  name: string
  fee: number
  enabled: boolean
  estimatedDays: string
  description: string
  states: string[]
}

export interface RegionalDeliverySettings {
  regions: {
    north: DeliveryRegionConfig
    south: DeliveryRegionConfig
    east: DeliveryRegionConfig
    west: DeliveryRegionConfig
  }
  freeDeliveryThreshold?: number
  updatedAt?: string | Date
}

export const DEFAULT_DELIVERY_SETTINGS: RegionalDeliverySettings = {
  regions: {
    north: {
      id: 'north',
      name: 'North',
      fee: 49,
      enabled: true,
      estimatedDays: '2-4 Business Days',
      description: 'Delhi NCR, Punjab, Haryana, UP, Uttarakhand, Rajasthan, J&K, Chandigarh',
      states: [
        'Delhi',
        'Haryana',
        'Punjab',
        'Himachal Pradesh',
        'Jammu and Kashmir',
        'Ladakh',
        'Uttar Pradesh',
        'Uttarakhand',
        'Rajasthan',
        'Chandigarh',
      ],
    },
    south: {
      id: 'south',
      name: 'South',
      fee: 69,
      enabled: true,
      estimatedDays: '3-5 Business Days',
      description: 'Karnataka, Tamil Nadu, Kerala, Telangana, Andhra Pradesh, Goa, Puducherry',
      states: [
        'Karnataka',
        'Tamil Nadu',
        'Kerala',
        'Telangana',
        'Andhra Pradesh',
        'Goa',
        'Puducherry',
      ],
    },
    east: {
      id: 'east',
      name: 'East',
      fee: 79,
      enabled: true,
      estimatedDays: '4-6 Business Days',
      description: 'West Bengal, Bihar, Jharkhand, Odisha, Assam & North-East States',
      states: [
        'West Bengal',
        'Bihar',
        'Jharkhand',
        'Odisha',
        'Assam',
        'Arunachal Pradesh',
        'Manipur',
        'Meghalaya',
        'Mizoram',
        'Nagaland',
        'Tripura',
        'Sikkim',
      ],
    },
    west: {
      id: 'west',
      name: 'West',
      fee: 59,
      enabled: true,
      estimatedDays: '2-4 Business Days',
      description: 'Maharashtra, Gujarat, Madhya Pradesh, Chhattisgarh, Daman & Diu',
      states: [
        'Maharashtra',
        'Gujarat',
        'Madhya Pradesh',
        'Chhattisgarh',
        'Dadra and Nagar Haveli and Daman and Diu',
      ],
    },
  },
}

const MarketplaceContext = createContext<any>(null)

const STORAGE_KEYS = {
  auth: 'ateliernp-auth-user-v1',
  cart: 'ateliernp-cart-v1',
  wishlist: 'ateliernp-wishlist-v1',
  products: 'ateliernp-products-v4',
  orders: 'ateliernp-orders-v2',
  coupons: 'ateliernp-coupons-v1',
  branding: 'ateliernp-branding-v2',
  delivery: 'ateliernp-delivery-settings-v1',
  selectedRegion: 'ateliernp-selected-region-v1',
}

const DEFAULT_COUPONS = {
  ATELIER10: { code: 'ATELIER10', type: 'percent', value: 10, label: '10% Off Atelier & Aquatics Drop' },
  AQUA15: { code: 'AQUA15', type: 'percent', value: 15, label: '15% Off Fish & Aquarium Gear' },
  CRAFTY10: { code: 'CRAFTY10', type: 'percent', value: 10, label: '10% Off Artisan Crafts' },
  HANDMADE20: { code: 'HANDMADE20', type: 'percent', value: 20, label: '20% Off Spring Sale' },
}

function safeReadStorage<T>(key: string, fallbackValue: T): T {
  if (typeof window === 'undefined') {
    return fallbackValue
  }

  try {
    const storedValue = window.localStorage.getItem(key)
    if (!storedValue) return fallbackValue
    const parsed = JSON.parse(storedValue)

    // Ensure currency formatting is clean
    if (Array.isArray(parsed) && key === STORAGE_KEYS.products) {
      return parsed.map((p) => ({
        ...p,
        price: typeof p.price === 'string' && p.price.includes('$')
          ? p.price.replace('$', '₹')
          : p.price,
      })) as unknown as T
    }
    return parsed
  } catch {
    return fallbackValue
  }
}

function buildAvatar(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export const DEFAULT_PATRON_USER = {
  name: 'Patron of NP Atelier',
  email: 'patron@npatelier.in',
  phone: '+91 93412 97124',
  address: 'Civil Lines, Royal Heritage Residency',
  pincode: '462001',
  city: 'Bhopal',
  state: 'Madhya Pradesh',
  avatar: 'NP',
  avatarImage: '',
  memberSince: '2026',
  role: 'patron',
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [branding, setBranding] = useState<BrandingSettings>(DEFAULT_BRANDING)
  const [products, setProducts] = useState<Product[]>([])
  const [isProductsLoading, setIsProductsLoading] = useState(true)
  const [cart, setCart] = useState<any[]>([])
  const [wishlist, setWishlist] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [isHydrated, setIsHydrated] = useState(false)
  const [isAuthLoading, setIsAuthLoading] = useState(false)
  const [orders, setOrders] = useState<any[]>([])
  const [availableCoupons, setAvailableCoupons] = useState<any>(DEFAULT_COUPONS)
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null)
  const [isGiftWrap, setIsGiftWrap] = useState(false)
  const [activeDepartment, setActiveDepartmentState] = useState<'all' | 'crafts' | 'aquarium'>('crafts')

  const isStorefrontAquaticRoute =
    !pathname || pathname === '/' || pathname.startsWith('/acquario-tropicale')
  const isAquaticTheme = activeDepartment === 'aquarium' && isStorefrontAquaticRoute

  const syncWorldDocumentTheme = useCallback((aquaticActive: boolean) => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    const nextWorld = aquaticActive ? 'aquarium' : 'crafts'
    if (root.getAttribute('data-world') !== nextWorld) {
      root.setAttribute('data-world', nextWorld)
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        aquaticActive ? AQUARIUM_THEME_META_COLOR : CRAFTS_THEME_META_COLOR
      )
    }
  }, [])

  const setActiveDepartment = useCallback(
    (dept: 'all' | 'crafts' | 'aquarium') => {
      syncWorldDocumentTheme(dept === 'aquarium' && isStorefrontAquaticRoute)
      setActiveDepartmentState(dept)
    },
    [isStorefrontAquaticRoute, syncWorldDocumentTheme]
  )

  useLayoutEffect(() => {
    syncWorldDocumentTheme(isAquaticTheme)
  }, [isAquaticTheme, syncWorldDocumentTheme])

  // Regional Delivery Settings & Customer Region Selection
  const [deliverySettings, setDeliverySettings] = useState<RegionalDeliverySettings>(DEFAULT_DELIVERY_SETTINGS)
  const [selectedRegion, setSelectedRegionState] = useState<RegionKey>('north')

  const setSelectedRegion = useCallback((region: string) => {
    const clean = String(region || '').trim().toLowerCase() as RegionKey
    if (['north', 'south', 'east', 'west'].includes(clean)) {
      setSelectedRegionState(clean)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.selectedRegion, clean)
      }
    }
  }, [])

  // High-performance decoupled modal dispatch (guarantees 0ms re-render overhead on data consumers)
  const {
    setIsCartOpen,
    setIsWishlistOpen,
    setIsAuthOpen,
    setIsProfileOpen,
    setProfileTab,
    openProfile,
    setIsSellOpen,
    setIsCheckoutOpen,
    setIsQuickSearchOpen,
  } = useModalDispatch()

  // Global Transition Loader (Signin, Signout, Page Switch)
  const [globalLoader, setGlobalLoader] = useState<GlobalLoaderState | null>(null)
  const lastLoaderTriggerTimeRef = useRef(0)

  const triggerGlobalLoader = useCallback(
    (options: {
      mode?: 'signin' | 'signout' | 'page_switch' | 'admin_signin' | 'admin_signout' | 'custom'
      title?: string
      subtitle?: string
      durationMs?: number
      onComplete?: () => void
    }) => {
      const now = Date.now()
      const isPageSwitch = (options.mode || 'page_switch') === 'page_switch'
      // Only debounce page_switch transitions; allow signout and signin to always execute immediately
      if (isPageSwitch && now - lastLoaderTriggerTimeRef.current < 1500) {
        if (options.onComplete) {
          options.onComplete()
        }
        return
      }
      lastLoaderTriggerTimeRef.current = now

      setGlobalLoader({
        isOpen: true,
        mode: options.mode || 'page_switch',
        title: options.title,
        subtitle: options.subtitle,
        durationMs: options.durationMs || 1800,
        onComplete: options.onComplete,
      })
    },
    []
  )

  const hideGlobalLoader = useCallback(() => {
    setGlobalLoader(null)
    if (typeof document !== 'undefined') {
      document.body.style.overflow = ''
    }
  }, [])

  // Toasts
  const [toasts, setToasts] = useState<any[]>([])
  const lastToastRef = useRef<{ title: string; message: string; timestamp: number } | null>(null)

  const showToast = useCallback(({ title, message, type = 'info' }: { title: string; message: string; type?: string }) => {
    const now = Date.now()
    // Suppress duplicate identical toasts within 1200ms
    if (
      lastToastRef.current &&
      lastToastRef.current.title === title &&
      lastToastRef.current.message === message &&
      now - lastToastRef.current.timestamp < 1200
    ) {
      return
    }
    lastToastRef.current = { title, message, timestamp: now }

    const id = now + Math.random().toString(36).substring(2, 6)
    setToasts((current) => {
      // Prevent identical duplicate toast from appearing twice simultaneously
      if (current.some((t) => t.title === title && t.message === message)) {
        return current
      }
      return [...current, { id, title, message, type }]
    })

    setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const removeToast = useCallback((id: string | number) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  // Sync state to local storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.branding, JSON.stringify(branding))
      document.title = `${branding.siteName} | ${branding.tagline}`
    }
  }, [branding])


  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart))
    }
  }, [cart])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist))
    }
  }, [wishlist])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEYS.coupons, JSON.stringify(availableCoupons))
    }
  }, [availableCoupons])

  useEffect(() => {
    if (!isHydrated) return
    if (typeof window !== 'undefined') {
      if (user) {
        window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(user))
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.auth)
      }
    }
  }, [user, isHydrated])

  // Hydrate user session/cart from localStorage on client mount, then load live products & orders from backend DB
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Clear any legacy static product/order caches so only live backend DB records render
      window.localStorage.removeItem(STORAGE_KEYS.products)
      window.localStorage.removeItem(STORAGE_KEYS.orders)

      const storedBranding = safeReadStorage<BrandingSettings | null>(STORAGE_KEYS.branding, null)
      if (storedBranding && storedBranding.siteName) {
        setBranding({
          ...DEFAULT_BRANDING,
          ...storedBranding,
          googleReviews: withDefaultGoogleReviews(storedBranding.googleReviews),
        })
      }

      const storedCart = safeReadStorage<any[] | null>(STORAGE_KEYS.cart, null)
      if (storedCart) setCart(storedCart)

      const storedWishlist = safeReadStorage<any[] | null>(STORAGE_KEYS.wishlist, null)
      if (storedWishlist) setWishlist(storedWishlist)

      const storedUser = safeReadStorage<any>(STORAGE_KEYS.auth, null)
      const isAdminSession = window.localStorage.getItem('ateliernp-admin-authenticated') === 'true'
      const storedAdminUser = safeReadStorage<any>('ateliernp-admin-user', null)

      if (storedUser && storedUser.email && storedUser.email !== 'patron@npatelier.in') {
        setUser(storedUser)
      } else if (isAdminSession) {
        const adminName = storedAdminUser?.name || 'NP Atelier Admin'
        const adminEmail = storedAdminUser?.email || 'npatelierindia@gmail.com'
        setUser({
          name: adminName,
          email: adminEmail,
          avatar: buildAvatar(adminName),
          avatarImage: '',
          role: 'admin',
          memberSince: '2026',
        })
      } else {
        setUser(null)
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(STORAGE_KEYS.auth)
        }
      }

      const storedCoupons = safeReadStorage<any>(STORAGE_KEYS.coupons, null)
      if (storedCoupons) setAvailableCoupons(storedCoupons)

      const storedDelivery = safeReadStorage<RegionalDeliverySettings | null>(STORAGE_KEYS.delivery, null)
      if (storedDelivery && storedDelivery.regions?.north) {
        setDeliverySettings((prev) => ({
          ...prev,
          ...storedDelivery,
          regions: {
            north: { ...prev.regions.north, ...(storedDelivery.regions.north || {}) },
            south: { ...prev.regions.south, ...(storedDelivery.regions.south || {}) },
            east: { ...prev.regions.east, ...(storedDelivery.regions.east || {}) },
            west: { ...prev.regions.west, ...(storedDelivery.regions.west || {}) },
          },
        }))
      }

      const storedReg = safeReadStorage<string | null>(STORAGE_KEYS.selectedRegion, null)
      if (storedReg && ['north', 'south', 'east', 'west'].includes(storedReg.toLowerCase())) {
        setSelectedRegionState(storedReg.toLowerCase() as RegionKey)
      }

      const urlParams = new URLSearchParams(window.location.search)
      const deptParam = urlParams.get('dept')
      if (deptParam === 'aquarium' || window.location.pathname.startsWith('/acquario-tropicale')) {
        setActiveDepartment('aquarium')
      } else if (deptParam === 'crafts') {
        setActiveDepartment('crafts')
      }

      setIsHydrated(true)
      setIsAuthLoading(false)
    }

    // 1. Consolidated High-Performance Bootstrap (Branding, Delivery, & Products in 1 round-trip, never stale-cached)
    fetch(`/api/bootstrap?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success) {
          if (data.settings) {
            setBranding((prev) => {
              const next = {
                ...prev,
                ...data.settings,
                googleReviews: withDefaultGoogleReviews(data.settings.googleReviews),
              }
              if (!next.logoImageUrl) {
                next.logoImageUrl = DEFAULT_BRANDING.logoImageUrl
                if (next.logoType === 'icon') {
                  next.logoType = DEFAULT_BRANDING.logoType
                }
              }
              return next
            })
          }
          if (data.delivery?.regions) {
            setDeliverySettings((prev) => ({
              ...prev,
              ...data.delivery,
              regions: {
                north: { ...prev.regions.north, ...(data.delivery.regions?.north || {}) },
                south: { ...prev.regions.south, ...(data.delivery.regions?.south || {}) },
                east: { ...prev.regions.east, ...(data.delivery.regions?.east || {}) },
                west: { ...prev.regions.west, ...(data.delivery.regions?.west || {}) },
              },
            }))
          }
          if (Array.isArray(data.products)) {
            lastProductsFetchRef.current = Date.now()
            const sig = getProductsSignature(data.products)
            if (sig !== productsSignatureRef.current) {
              productsSignatureRef.current = sig
              setProducts(data.products)
            }
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setIsProductsLoading(false)
      })

    // 2. Only fetch full order history if visitor is browsing admin or customer profile
    if (typeof window !== 'undefined') {
      const pathname = window.location.pathname
      if (pathname.includes('/admin') || pathname.includes('/profile')) {
        lastOrdersFetchRef.current = Date.now()
        fetch(`/api/orders?t=${Date.now()}`, { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.success && Array.isArray(data?.orders)) {
              const sig = getOrdersSignature(data.orders)
              if (sig !== ordersSignatureRef.current) {
                ordersSignatureRef.current = sig
                setOrders(data.orders)
              }
            }
          })
          .catch(() => {})
      }
    }
  }, [])

  const updateBranding = useCallback(
    async (
      newBranding: Partial<BrandingSettings>,
      options?: { skipServerSave?: boolean; silent?: boolean }
    ) => {
      setBranding((current) => {
        const updated = { ...current, ...newBranding }
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEYS.branding, JSON.stringify(updated))
          document.title = `${updated.siteName} | ${updated.tagline}`
        }
        return updated
      })

      if (!options?.skipServerSave) {
        try {
          const res = await fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newBranding),
          })
          const data = await res.json()
          if (data?.success && data?.settings) {
            setBranding(data.settings)
          }
        } catch (err) {
          console.error('Failed to sync branding to server:', err)
        }
      }

      if (!options?.silent) {
        showToast({
          title: 'Branding Updated Live',
          message: 'New store name & logo applied permanently across the entire website.',
          type: 'success',
        })
      }
    },
    [showToast]
  )

  const resetBranding = useCallback(async () => {
    await updateBranding(DEFAULT_BRANDING)
    showToast({
      title: 'Branding Reset',
      message: 'Storefront branding restored to default settings.',
      type: 'info',
    })
  }, [updateBranding, showToast])

  const updateDeliverySettings = useCallback(async (newDelivery: Partial<RegionalDeliverySettings>) => {
    setDeliverySettings((current) => {
      const updated: RegionalDeliverySettings = {
        ...current,
        ...newDelivery,
        regions: {
          north: { ...current.regions.north, ...(newDelivery.regions?.north || {}) },
          south: { ...current.regions.south, ...(newDelivery.regions?.south || {}) },
          east: { ...current.regions.east, ...(newDelivery.regions?.east || {}) },
          west: { ...current.regions.west, ...(newDelivery.regions?.west || {}) },
        },
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.delivery, JSON.stringify(updated))
      }
      return updated
    })

    try {
      const res = await fetch('/api/delivery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDelivery),
      })
      const data = await res.json()
      if (data?.success && data?.settings) {
        setDeliverySettings(data.settings)
      }
    } catch (err) {
      console.error('Failed to sync delivery settings to server:', err)
    }

    showToast({
      title: 'Delivery Rules Saved',
      message: 'Regional delivery shipping rates and state mappings updated permanently.',
      type: 'success',
    })
  }, [showToast])

  const productLookup = useMemo(() => {
    const map = new Map<string | number, Product>()
    for (const item of products) {
      if (!item) continue
      map.set(item.id, item)
      map.set(String(item.id), item)
      if ((item as any)._id) {
        map.set((item as any)._id, item)
        map.set(String((item as any)._id), item)
      }
    }
    return map
  }, [products])

  const wishlistedProducts = useMemo(
    () => wishlist.map((id) => productLookup.get(id) || productLookup.get(String(id))).filter(Boolean),
    [wishlist, productLookup]
  )

  const isWishlisted = useCallback((id: string | number) => wishlist.some((wId) => String(wId) === String(id)), [wishlist])

  const toggleWishlist = useCallback((productId: string | number) => {
    const product = productLookup.get(productId) || productLookup.get(String(productId))
    const title = product?.title || 'Item'
    const exists = wishlist.some((wId) => String(wId) === String(productId))

    if (exists) {
      setWishlist((current) => current.filter((id) => String(id) !== String(productId)))
      showToast({
        title: 'Removed from Saved',
        message: `${title} was removed from your favorites.`,
        type: 'info',
      })
    } else {
      setWishlist((current) => (current.some((wId) => String(wId) === String(productId)) ? current : [...current, productId]))
      showToast({
        title: 'Saved to Wishlist',
        message: `${title} added to your curated list.`,
        type: 'success',
      })
    }
  }, [productLookup, wishlist, showToast])

  const addToCart = useCallback(
    (product: any, quantity: number | string = 1, customization: any = null) => {
      const safeQuantity = Math.max(1, Math.floor(Number(quantity)) || 1)
      const targetProdId = String(product.id ?? product._id ?? '')
      const cartItemId = customization ? `${targetProdId}-${Date.now()}` : targetProdId

      setCart((current) => {
        const existingIndex = current.findIndex((item) => {
          if (customization) return false
          return (
            (String(item.productId) === targetProdId ||
             String(item.cartItemId) === targetProdId ||
             (product._id && (String(item.productId) === String(product._id) || String(item.cartItemId) === String(product._id)))) &&
            !item.customization
          )
        })

        if (existingIndex > -1) {
          const next = [...current]
          next[existingIndex] = {
            ...next[existingIndex],
            quantity: next[existingIndex].quantity + safeQuantity,
          }
          return next
        }

        return [
          ...current,
          {
            cartItemId,
            productId: targetProdId,
            quantity: safeQuantity,
            customization,
            department: product.department || (aquariumCategories.includes(product.category) ? 'aquarium' : 'crafts'),
          },
        ]
      })

      showToast({
        title: 'Added to Bag',
        message: `${safeQuantity}x "${product.title}" is ready in your cart.`,
        type: 'cart',
      })
    },
    [showToast]
  )

  const removeFromCart = useCallback(
    (cartItemId: string | number) => {
      setCart((current) =>
        current.filter(
          (item) => String(item.cartItemId) !== String(cartItemId) && String(item.productId) !== String(cartItemId)
        )
      )
      showToast({
        title: 'Item Removed',
        message: 'Product removed from your shopping bag.',
        type: 'info',
      })
    },
    [showToast]
  )

  const setCartQuantity = useCallback(
    (cartItemId: string | number, quantity: number | string) => {
      const targetQty = Number.parseInt(String(quantity), 10) || 0
      if (targetQty <= 0) {
        removeFromCart(cartItemId)
        return
      }

      setCart((current) =>
        current.map((item) =>
          String(item.cartItemId) === String(cartItemId) || String(item.productId) === String(cartItemId)
            ? { ...item, quantity: targetQty }
            : item
        )
      )
    },
    [removeFromCart]
  )

  const moveAllWishlistToCart = useCallback(() => {
    if (wishlistedProducts.length === 0) return

    setCart((current) => {
      const next = [...current]
      for (const prod of wishlistedProducts) {
        if (!prod) continue
        const existingIdx = next.findIndex(
          (item) =>
            (String(item.productId) === String(prod.id) ||
             (prod._id && String(item.productId) === String(prod._id))) &&
            !item.customization
        )
        if (existingIdx > -1) {
          next[existingIdx].quantity += 1
        } else {
          next.push({
            cartItemId: prod.id,
            productId: prod.id,
            quantity: 1,
            customization: null,
            department: prod.department || (aquariumCategories.includes(prod.category) ? 'aquarium' : 'crafts'),
          })
        }
      }
      return next
    })

    setWishlist([])
    setIsWishlistOpen(false)
    setIsCartOpen(true)

    showToast({
      title: 'Wishlist Moved to Bag',
      message: `${wishlistedProducts.length} items moved to your bag.`,
      type: 'cart',
    })
  }, [wishlistedProducts, setIsWishlistOpen, setIsCartOpen, showToast])

  const cartItems = useMemo(
    () =>
      cart
        .map((item) => {
          const product = productLookup.get(item.productId)
          if (!product) return null

          return {
            ...product,
            cartItemId: item.cartItemId || item.productId,
            customization: item.customization,
            quantity: item.quantity,
            department: product.department || item.department || (aquariumCategories.includes(product.category) ? 'aquarium' : 'crafts'),
          }
        })
        .filter(Boolean),
    [cart, productLookup]
  )

  const cartRawSubtotal = useMemo(
    () =>
      cartItems.reduce((total, item) => {
        const amount = Number.parseFloat(String(item.price).replace(/[^0-9.]/g, '')) || 0
        return total + amount * item.quantity
      }, 0),
    [cartItems]
  )

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0
    if (appliedCoupon.type === 'percent') {
      return (cartRawSubtotal * appliedCoupon.value) / 100
    }
    if (appliedCoupon.type === 'fixed') {
      return Math.min(cartRawSubtotal, appliedCoupon.value)
    }
    return 0
  }, [appliedCoupon, cartRawSubtotal])

  const shippingCost = useMemo(() => {
    if (cartItems.length === 0) {
      return 0
    }
    const regKey = (selectedRegion || 'north').toLowerCase() as RegionKey
    const regionConfig = deliverySettings.regions?.[regKey]
    if (regionConfig && regionConfig.enabled) {
      return Number(regionConfig.fee) || 0
    }
    // If selected region is disabled, fall back to first enabled region or 0
    const firstEnabled = Object.values(deliverySettings.regions || {}).find((r) => r.enabled)
    return firstEnabled ? Number(firstEnabled.fee) || 0 : 0
  }, [cartItems.length, selectedRegion, deliverySettings])

  const giftWrapCost = 0

  const cartFinalTotal = useMemo(
    () => Math.max(0, cartRawSubtotal - discountAmount + shippingCost + giftWrapCost),
    [cartRawSubtotal, discountAmount, shippingCost, giftWrapCost]
  )

  const cartCount = useMemo(() => cartItems.reduce((total, item) => total + item.quantity, 0), [cartItems])

  const applyCouponCode = useCallback(
    (code: string) => {
      const cleanCode = code.trim().toUpperCase()
      if (availableCoupons[cleanCode]) {
        setAppliedCoupon(availableCoupons[cleanCode])
        showToast({
          title: 'Coupon Applied',
          message: `${availableCoupons[cleanCode].label} has been activated.`,
          type: 'success',
        })
        return { success: true, message: 'Coupon applied successfully!' }
      }
      showToast({
        title: 'Invalid Code',
        message: 'Code not recognized. Try ATELIER10 or AQUA15',
        type: 'error',
      })
      return { success: false, message: 'Invalid coupon code.' }
    },
    [availableCoupons, showToast]
  )

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null)
    showToast({
      title: 'Coupon Removed',
      message: 'Discount code has been detached.',
      type: 'info',
    })
  }, [showToast])

  const addCoupon = useCallback(
    (coupon: any) => {
      const code = coupon.code.trim().toUpperCase()
      setAvailableCoupons((current: any) => ({
        ...current,
        [code]: {
          code,
          type: coupon.type || 'percent',
          value: Number(coupon.value) || 10,
          label: coupon.label || `${coupon.value}% Discount`,
        },
      }))
      showToast({
        title: 'Coupon Created',
        message: `Coupon code "${code}" is now active in store.`,
        type: 'success',
      })
    },
    [showToast]
  )

  const deleteCoupon = useCallback(
    (code: string) => {
      setAvailableCoupons((current: any) => {
        const next = { ...current }
        delete next[code]
        return next
      })
      showToast({
        title: 'Coupon Deleted',
        message: `Coupon "${code}" has been disabled.`,
        type: 'info',
      })
    },
    [showToast]
  )

  const clearCart = useCallback(() => setCart([]), [])

  const createOrder = async (orderData: any) => {
    if (cartItems.length === 0) {
      showToast({
        title: 'Bag is Empty',
        message: 'Please add items to your shopping bag before placing an order.',
        type: 'error',
      })
      return null
    }

    const customerEmail =
      orderData?.email ||
      (user?.email && user?.email !== 'patron@npatelier.in' ? user.email : '') ||
      orderData?.userEmail ||
      user?.email ||
      'patron@npatelier.in'

    const customerName =
      orderData?.fullName ||
      orderData?.name ||
      (user?.name && user?.name !== 'Patron' ? user.name : '') ||
      'Patron'

    const customerPhone = orderData?.phone || user?.phone || ''

    const hasAquariumItem = cartItems.some((i: any) => i.department === 'aquarium')
    const regKey = (orderData?.deliveryRegion || selectedRegion || 'north').toLowerCase() as RegionKey
    const regionConfig = deliverySettings.regions?.[regKey] || deliverySettings.regions?.north
    const regionDisplayName = regionConfig?.name || 'North'
    const finalDeliveryFee = regionConfig?.enabled ? Number(regionConfig.fee) || 0 : shippingCost

    const newOrderId = `CRFT-${Math.floor(100000 + Math.random() * 900000)}`
    const newOrder = {
      orderId: newOrderId,
      date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }),
      items: [...cartItems],
      subtotal: cartRawSubtotal,
      discount: discountAmount,
      deliveryRegion: regionDisplayName,
      deliveryRegionKey: regKey,
      deliveryFee: finalDeliveryFee,
      shipping: finalDeliveryFee,
      giftWrap: giftWrapCost,
      total: Math.max(0, cartRawSubtotal - discountAmount + finalDeliveryFee + giftWrapCost),
      customer: {
        ...orderData,
        deliveryRegion: regionDisplayName,
        deliveryFee: finalDeliveryFee,
        fullName: customerName,
        userId: customerEmail,
        userEmail: customerEmail,
        phone: customerPhone,
      },
      status: 'Pending Confirmation',
      estimatedDelivery: new Date(Date.now() + 4 * 86400000).toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
      }),
    }

    setOrders((current) => [newOrder, ...current])
    clearCart()
    setAppliedCoupon(null)

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem('ateliernp-my-order-ids')
        const list = raw ? JSON.parse(raw) : []
        if (!list.includes(newOrderId)) {
          list.unshift(newOrderId)
          window.localStorage.setItem('ateliernp-my-order-ids', JSON.stringify(list))
        }
      } catch {}
    }

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder),
      })
    } catch (err) {
      console.error('Failed to sync new order to server:', err)
    }

    // Automatically remember and save customer delivery address for 1-click future orders
    if (orderData.address || orderData.phone || orderData.fullName) {
      const shippingDetails = {
        fullName: orderData.fullName || user?.name || '',
        phone: orderData.phone || user?.phone || '',
        email: orderData.email || user?.email || '',
        address: orderData.address || user?.address || '',
        city: orderData.city || user?.city || '',
        state: orderData.state || user?.state || '',
        zip: orderData.zip || orderData.pincode || user?.pincode || '',
      }
      saveShippingAddress(shippingDetails)
      setUser((prev: any) => {
        const next = {
          ...prev,
          name: shippingDetails.fullName || prev?.name,
          phone: shippingDetails.phone || prev?.phone,
          email: shippingDetails.email || prev?.email,
          address: shippingDetails.address || prev?.address,
          city: shippingDetails.city || prev?.city,
          state: shippingDetails.state || prev?.state,
          pincode: shippingDetails.zip || prev?.pincode,
        }
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(next))
        }
        return next
      })
    }

    showToast({
      title: 'WhatsApp Order Placed',
      message: `Order #${newOrder.orderId} recorded! Opening WhatsApp concierge...`,
      type: 'success',
    })

    return newOrder
  }

  const recordDirectWhatsAppOrder = useCallback(
    async (params: {
      product: any
      quantity?: number
      customization?: any
    }) => {
      const { product, quantity = 1, customization } = params
      const rawPrice =
        typeof product.price === 'string'
          ? parseFloat(product.price.replace(/[^0-9.]/g, ''))
          : Number(product.price) || 0
      const qty = Math.max(1, Number(quantity) || 1)
      const itemTotal = rawPrice * qty

      const savedAddr = getSavedShippingAddress()
      const customerEmail =
        user?.email && user?.email !== 'patron@npatelier.in'
          ? user.email
          : savedAddr?.email || 'patron@npatelier.in'
      const customerName =
        user?.name && user?.name !== 'Patron'
          ? user.name
          : savedAddr?.fullName || 'Patron'
      const customerPhone = user?.phone || savedAddr?.phone || ''

      const isAquatics = product.department === 'aquarium'
      const orderId = `CRFT-${Math.floor(100000 + Math.random() * 900000)}`

      const newOrder = {
        orderId,
        date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }),
        items: [
          {
            id: product.id ?? product._id,
            title: product.title,
            price: product.price,
            quantity: qty,
            image: product.image,
            department: product.department,
            category: product.category,
            customization,
          },
        ],
        subtotal: itemTotal,
        discount: 0,
        deliveryRegion: 'North',
        deliveryRegionKey: 'north',
        deliveryFee: 0,
        shipping: 0,
        total: itemTotal,
        customer: {
          fullName: customerName,
          userId: customerEmail,
          userEmail: customerEmail,
          phone: customerPhone,
          address: user?.address || savedAddr?.address || '',
          city: user?.city || savedAddr?.city || '',
          state: user?.state || savedAddr?.state || '',
          deliveryRegion: 'North',
          deliveryFee: 0,
        },
        status: isAquatics ? 'Aquatic Packing & Oxygenation' : 'Handcrafting & Packing',
        estimatedDelivery: new Date(Date.now() + 4 * 86400000).toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
        }),
      }

      setOrders((current) => [newOrder, ...current])

      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem('ateliernp-my-order-ids')
          const list = raw ? JSON.parse(raw) : []
          if (!list.includes(orderId)) {
            list.unshift(orderId)
            window.localStorage.setItem('ateliernp-my-order-ids', JSON.stringify(list))
          }
        } catch {}
      }

      try {
        await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newOrder),
        })
      } catch (err) {
        console.error('Failed to sync direct whatsapp order to server:', err)
      }

      return newOrder
    },
    [user]
  )

  const updateOrderStatus = useCallback(
    async (orderId: string, newStatus: string) => {
      setOrders((current) =>
        current.map((order) => (order.orderId === orderId ? { ...order, status: newStatus } : order))
      )

      try {
        await fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, status: newStatus }),
        })
      } catch (err) {
        console.error('Failed to sync order status to server:', err)
      }

      showToast({
        title: 'Order Status Updated',
        message: `Order #${orderId} marked as "${newStatus}".`,
        type: 'success',
      })
    },
    [showToast]
  )

  const updateOrderPaymentStatus = useCallback(
    async (orderId: string, paymentStatus: 'Unpaid' | 'Paid') => {
      setOrders((current) =>
        current.map((order) => (order.orderId === orderId ? { ...order, paymentStatus } : order))
      )

      try {
        await fetch('/api/orders', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, paymentStatus }),
        })
      } catch (err) {
        console.error('Failed to sync payment status to server:', err)
      }

      showToast({
        title: paymentStatus === 'Paid' ? 'Payment Marked Paid ✓' : 'Marked Unpaid',
        message: `Order #${orderId} payment status updated to ${paymentStatus}.`,
        type: paymentStatus === 'Paid' ? 'success' : 'info',
      })
    },
    [showToast]
  )

  const lastProductsFetchRef = useRef<number>(0)
  const lastOrdersFetchRef = useRef<number>(0)
  const productsSignatureRef = useRef<string>('')
  const ordersSignatureRef = useRef<string>('')

  const getProductsSignature = (list: any[]) =>
    list.length === 0
      ? '0'
      : `${list.length}:${list.map((p) => `${p.id}|${p.price}|${p.stock ?? ''}|${p.title}`).join(',')}`

  const getOrdersSignature = (list: any[]) =>
    list.length === 0
      ? '0'
      : `${list.length}:${list.map((o) => `${o.orderId}|${o.status}|${o.paymentStatus ?? ''}`).join(',')}`

  const refreshOrders = useCallback(async (force = false) => {
    const now = Date.now()
    if (!force && now - lastOrdersFetchRef.current < 8000) return
    lastOrdersFetchRef.current = now
    try {
      const res = await fetch(`/api/orders?t=${now}`, { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (data?.success && Array.isArray(data.orders)) {
          const sig = getOrdersSignature(data.orders)
          if (sig !== ordersSignatureRef.current) {
            ordersSignatureRef.current = sig
            setOrders(data.orders)
          }
        }
      }
    } catch {}
  }, [])

  const refreshProducts = useCallback(async (force = false) => {
    const now = Date.now()
    if (!force && now - lastProductsFetchRef.current < 10000) return
    lastProductsFetchRef.current = now

    try {
      const res = await fetch(`/api/products?t=${now}`, { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (data?.success && Array.isArray(data.products)) {
          const sig = getProductsSignature(data.products)
          if (sig !== productsSignatureRef.current) {
            productsSignatureRef.current = sig
            setProducts(data.products)
          }
        }
      }
    } catch {} finally {
      setIsProductsLoading(false)
    }
  }, [])

  const broadcastCatalogUpdate = useCallback((updatedProducts?: Product[]) => {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem('ateliernp-catalog-sync-ts', String(Date.now()))
    } catch {}
    try {
      if ('BroadcastChannel' in window) {
        const ch = new BroadcastChannel('ateliernp-catalog-sync')
        ch.postMessage({
          type: 'PRODUCTS_UPDATED',
          products: Array.isArray(updatedProducts) ? updatedProducts : undefined,
          ts: Date.now(),
        })
        ch.close()
      }
    } catch {}
  }, [])

  // Real-time storefront catalog sync across tabs, focus switches, route changes, and active sessions
  useEffect(() => {
    if (typeof window === 'undefined') return

    let channel: BroadcastChannel | null = null
    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('ateliernp-catalog-sync')
        channel.onmessage = (event) => {
          if (event.data?.type === 'PRODUCTS_UPDATED') {
            if (Array.isArray(event.data.products)) {
              setProducts(event.data.products)
            } else {
              refreshProducts(true)
            }
          }
        }
      } catch {}
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'ateliernp-catalog-sync-ts') {
        refreshProducts(true)
      }
      if (
        e.key === STORAGE_KEYS.auth ||
        e.key === 'ateliernp-admin-authenticated' ||
        e.key === 'ateliernp-admin-user'
      ) {
        const nextStoredUser = safeReadStorage<any>(STORAGE_KEYS.auth, null)
        const nextAdminAuth =
          window.localStorage.getItem('ateliernp-admin-authenticated') === 'true'
        const nextAdminUser = safeReadStorage<any>('ateliernp-admin-user', null)
        if (nextStoredUser && nextStoredUser.email && nextStoredUser.email !== 'patron@npatelier.in') {
          setUser(nextStoredUser)
        } else if (nextAdminAuth) {
          const adminName = nextAdminUser?.name || 'NP Atelier Admin'
          setUser({
            name: adminName,
            email: nextAdminUser?.email || 'npatelierindia@gmail.com',
            avatar: buildAvatar(adminName),
            avatarImage: '',
            role: 'admin',
            memberSince: '2026',
          })
        } else {
          setUser(null)
        }
      }
    }

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshProducts(false)
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleFocusOrVisible)
    document.addEventListener('visibilitychange', handleFocusOrVisible)

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshProducts(false)
      }
    }, 60000)

    return () => {
      channel?.close()
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleFocusOrVisible)
      document.removeEventListener('visibilitychange', handleFocusOrVisible)
      window.clearInterval(pollInterval)
    }
  }, [refreshProducts])

  // Refresh products (and orders when entering admin/profile) immediately on route change
  useEffect(() => {
    refreshProducts(false)
    if (pathname?.includes('/admin') || pathname?.includes('/profile')) {
      refreshOrders()
    }
  }, [pathname, refreshProducts, refreshOrders])

  const login = useCallback(
    (userData: {
      name: string
      email: string
      phone?: string
      address?: string
      pincode?: string
      city?: string
      state?: string
      password?: string
    }) => {
      const cleanedName = (userData.name || '').trim()
      const cleanedEmail = (userData.email || '').trim().toLowerCase()
      const isAdminEmail = cleanedEmail === 'npatelierindia@gmail.com'

      const newUser = {
        name: cleanedName,
        email: cleanedEmail,
        phone: userData.phone || '',
        address: userData.address || '',
        pincode: userData.pincode || '',
        city: userData.city || '',
        state: userData.state || '',
        avatar: buildAvatar(cleanedName),
        avatarImage: '',
        memberSince: '2026',
        role: isAdminEmail ? 'admin' : 'customer',
      }

      setUser(newUser)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(newUser))
      }

      // Persist address to addressBook
      if (userData.address || userData.phone || userData.name) {
        saveShippingAddress({
          fullName: userData.name,
          phone: userData.phone,
          email: userData.email,
          address: userData.address,
          city: userData.city,
          state: userData.state,
          zip: userData.pincode,
        })
      }

      showToast({
        title: `Welcome, ${cleanedName}!`,
        message: `Signed in to ${branding.siteName}.`,
        type: 'success',
      })
    },
    [branding.siteName, showToast]
  )

  const updateUser = useCallback(
    (updatedFields: Partial<any>) => {
      setUser((prev: any) => {
        const next = { ...prev, ...updatedFields }
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(STORAGE_KEYS.auth, JSON.stringify(next))
        }
        return next
      })

      // Also sync to saved shipping address
      if (updatedFields.address || updatedFields.phone || updatedFields.name || updatedFields.pincode) {
        saveShippingAddress({
          fullName: updatedFields.name,
          phone: updatedFields.phone,
          email: updatedFields.email,
          address: updatedFields.address,
          city: updatedFields.city,
          state: updatedFields.state,
          zip: updatedFields.pincode || updatedFields.zip,
        })
      }

      showToast({
        title: 'Profile Updated',
        message: 'Your personal details and address have been saved.',
        type: 'success',
      })
    },
    [showToast]
  )

  const logout = useCallback(
    (onComplete?: () => void) => {
      // 1. Immediately terminate active user session
      setUser(null)
      setIsProfileOpen(false)
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_KEYS.auth)
        window.localStorage.removeItem('ateliernp-admin-authenticated')
        window.localStorage.removeItem('ateliernp-admin-user')
        window.localStorage.removeItem('ateliernp-my-order-ids')
        window.localStorage.removeItem('ateliernp-shipping-address-v1')
      }

      // 2. Play transition loader and show confirmation toast
      triggerGlobalLoader({
        mode: 'signout',
        title: 'NP Atelier Patron Sign Out',
        subtitle: 'Securing Session & Sealing Atelier Vault',
        durationMs: 1800,
        onComplete: () => {
          showToast({
            title: 'Signed Out',
            message: 'You have safely signed out of your account.',
            type: 'info',
          })
          if (onComplete) {
            onComplete()
          }
        },
      })
    },
    [triggerGlobalLoader, showToast]
  )

  const addProduct = useCallback(
    async (productData: any) => {
      const rawPrice = String(productData.price || '').trim()
      const formattedPrice = rawPrice.startsWith('₹') ? rawPrice : `₹${rawPrice}`

      const isAquarium =
        productData.department === 'aquarium' ||
        aquariumCategories.includes(productData.category)

      const fallbackImage = isAquarium
        ? 'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052251/atelier_craft_marketplace/royal-discus-aquarium.jpg'
        : 'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052208/atelier_craft_marketplace/ceramic-mug.jpg'

      const normalizedImages = Array.from(
        new Set(
          [productData.image, ...(Array.isArray(productData.images) ? productData.images : [])]
            .map((u) => String(u || '').trim())
            .filter(Boolean)
        )
      ).slice(0, 5)

      const finalImages = normalizedImages.length > 0 ? normalizedImages : [fallbackImage]

      const nextProduct: Product = {
        id: Date.now(),
        title: productData.title.trim(),
        description: (productData.description || '').trim(),
        department: isAquarium ? 'aquarium' : 'crafts',
        category: productData.category.trim(),
        subCategory: productData.subCategory || productData.category.trim(),
        price: formattedPrice,
        image: finalImages[0],
        images: finalImages,
        badges: productData.badges || ['New', 'In Stock'],
        rating: 5.0,
        reviews: 1,
        stock: productData.stock !== undefined ? Number(productData.stock) : 25,
        isUserCreated: true,
        artisanName: productData.artisanName || user?.name || (isAquarium ? 'Aquatic Master' : 'Local Artisan'),
        aquaticSpecs: isAquarium ? productData.aquaticSpecs : undefined,
      }

      setProducts((current) => [nextProduct, ...current])

      try {
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextProduct),
        })
        if (res.ok) {
          const data = await res.json()
          if (data?.success && Array.isArray(data.products)) {
            setProducts(data.products)
            broadcastCatalogUpdate(data.products)
          } else {
            broadcastCatalogUpdate()
          }
        } else {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData?.error || 'Failed to save product to server')
        }
      } catch (err) {
        console.error('Failed to sync new product to server:', err)
        refreshProducts(true)
        throw err
      }

      showToast({
        title: 'Product Listed Live',
        message: `"${nextProduct.title}" is now available in ${nextProduct.category}.`,
        type: 'success',
      })
    },
    [user?.name, showToast, broadcastCatalogUpdate, refreshProducts]
  )

  const editProduct = useCallback(
    async (productId: string | number, updatedData: any) => {
      let updatedItem: any = null
      setProducts((current) =>
        current.map((prod) => {
          if (prod.id === productId) {
            let updatedPrice = prod.price
            if (updatedData.price) {
              const raw = String(updatedData.price).trim()
              updatedPrice = raw.startsWith('₹') ? raw : `₹${raw}`
            }

            const isAquarium =
              updatedData.department === 'aquarium' ||
              aquariumCategories.includes(updatedData.category || prod.category)

            const normalizedImages =
              updatedData.image !== undefined || Array.isArray(updatedData.images)
                ? Array.from(
                    new Set(
                      [
                        updatedData.image,
                        ...(Array.isArray(updatedData.images) ? updatedData.images : []),
                      ]
                        .map((u) => String(u || '').trim())
                        .filter(Boolean)
                    )
                  ).slice(0, 5)
                : undefined

            updatedItem = {
              ...prod,
              ...updatedData,
              ...(normalizedImages && normalizedImages.length > 0
                ? { image: normalizedImages[0], images: normalizedImages }
                : {}),
              department: isAquarium ? 'aquarium' : 'crafts',
              price: updatedPrice,
              aquaticSpecs: isAquarium ? (updatedData.aquaticSpecs || prod.aquaticSpecs) : undefined,
            }
            return updatedItem
          }
          return prod
        })
      )

      if (updatedItem) {
        try {
          const res = await fetch('/api/products', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedItem),
          })
          if (res.ok) {
            const data = await res.json()
            if (data?.success && Array.isArray(data.products)) {
              setProducts(data.products)
              broadcastCatalogUpdate(data.products)
            } else {
              broadcastCatalogUpdate()
            }
          }
        } catch (err) {
          console.error('Failed to sync edited product to server:', err)
        }
      }

      showToast({
        title: 'Product Updated',
        message: 'Product details saved & updated permanently.',
        type: 'success',
      })
    },
    [showToast, broadcastCatalogUpdate]
  )

  const deleteProduct = useCallback(
    async (productId: string | number) => {
      setProducts((current) => current.filter((prod) => prod.id !== productId))

      try {
        const res = await fetch(`/api/products?id=${productId}`, { method: 'DELETE' })
        if (res.ok) {
          const data = await res.json()
          if (data?.success && Array.isArray(data.products)) {
            setProducts(data.products)
            broadcastCatalogUpdate(data.products)
          } else {
            broadcastCatalogUpdate()
          }
        }
      } catch (err) {
        console.error('Failed to sync deleted product to server:', err)
      }

      showToast({
        title: 'Product Deleted',
        message: 'Product removed from marketplace and database.',
        type: 'info',
      })
    },
    [showToast, broadcastCatalogUpdate]
  )

  const addReview = useCallback(
    (productId: string | number, review: any) => {
      setProducts((current) =>
        current.map((prod) => {
          if (prod.id === productId) {
            const currentCount = prod.reviews || 10
            const currentRating = prod.rating || 4.8
            const newRating = Number(((currentRating * currentCount + review.rating) / (currentCount + 1)).toFixed(1))
            return {
              ...prod,
              rating: newRating,
              reviews: currentCount + 1,
            }
          }
          return prod
        })
      )

      showToast({
        title: 'Review Posted',
        message: 'Thank you for sharing your feedback with the community.',
        type: 'success',
      })
    },
    [showToast]
  )

  const value = useMemo(
    () => ({
      branding,
      updateBranding,
      resetBranding,
      deliverySettings,
      updateDeliverySettings,
      selectedRegion,
      setSelectedRegion,
      products,
      isProductsLoading,
      cartItems,
      cart: cartItems,
      cartSubtotal: cartRawSubtotal,
      cartFinalTotal,
      discountAmount,
      shippingCost,
      giftWrapCost,
      isGiftWrap,
      setIsGiftWrap,
      cartCount,
      wishlist,
      wishlistedProducts,
      appliedCoupon,
      availableCoupons,
      orders,
      user,
      toasts,
      activeDepartment,
      isAquaticTheme,
      setActiveDepartment,
      setIsCartOpen,
      setIsWishlistOpen,
      setIsAuthOpen,
      setIsProfileOpen,
      setProfileTab,
      openProfile,
      setIsSellOpen,
      setIsCheckoutOpen,
      setIsQuickSearchOpen,
      toggleWishlist,
      isWishlisted,
      moveAllWishlistToCart,
      addToCart,
      setCartQuantity,
      removeFromCart,
      clearCart,
      applyCouponCode,
      removeCoupon,
      addCoupon,
      deleteCoupon,
      createOrder,
      recordDirectWhatsAppOrder,
      updateOrderStatus,
      updateOrderPaymentStatus,
      refreshOrders,
      login,
      updateUser,
      logout,
      isAuthLoading,
      globalLoader,
      triggerGlobalLoader,
      hideGlobalLoader,
      addProduct,
      editProduct,
      deleteProduct,
      refreshProducts,
      addReview,
      showToast,
      removeToast,
    }),
    [
      branding,
      deliverySettings,
      selectedRegion,
      products,
      isProductsLoading,
      cartItems,
      cartRawSubtotal,
      cartFinalTotal,
      discountAmount,
      shippingCost,
      giftWrapCost,
      isGiftWrap,
      cartCount,
      wishlist,
      wishlistedProducts,
      appliedCoupon,
      availableCoupons,
      orders,
      user,
      toasts,
      activeDepartment,
      isAquaticTheme,
      isAuthLoading,
      globalLoader,
      triggerGlobalLoader,
      hideGlobalLoader,
      logout,
      refreshProducts,
    ]
  )

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMarketplace() {
  const context = useContext(MarketplaceContext)

  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider')
  }

  return context
}
