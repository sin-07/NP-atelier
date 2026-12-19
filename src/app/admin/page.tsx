"use client"

import { useState, useMemo, useEffect, useRef, useDeferredValue, useCallback } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit,
  ExternalLink,
  Eye,
  Fish,
  Globe,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  List,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Monitor,
  Package,
  PackageCheck,
  Palette,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  MapPin,
  Compass,
  Upload,
  Users,
  X,
} from 'lucide-react'
import {
  useMarketplace,
  BrandingSettings,
  DEFAULT_BRANDING,
  RegionalDeliverySettings,
  DEFAULT_DELIVERY_SETTINGS,
  RegionKey,
} from '../../context/MarketplaceContext'
import {
  craftCategories,
  aquariumCategories,
  Product,
  AquaticSpecs,
} from '../../data/products'
import { fallbackCraftImage } from '../../utils/fallbackImage'
import { BrandTitle, NpMonogramSvg } from '../../components/BrandTypography'
import AtelierSelect from '../../components/AtelierSelect'
import { buildCustomerUpiWhatsAppUrl } from '../../utils/upiPayment'
import type { CustomerReview } from '../../lib/serverDb'

const AdminLoginForm = dynamic(() => import('../../components/AdminLoginForm'), {
  ssr: false,
})
const AdminGoogleReviewsPanel = dynamic(
  () => import('../../components/AdminGoogleReviewsPanel'),
  { ssr: false }
)

/** Downscales oversized camera photos (>900KB) client-side before upload so Cloudinary/API stays fast. */
async function optimizeImageFileIfNeeded(file: File): Promise<File> {
  if (
    typeof window === 'undefined' ||
    file.size <= 900 * 1024 ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml'
  ) {
    return file
  }
  try {
    const objectUrl = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = reject
        el.src = objectUrl
      })
      const maxDim = 1600
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1))
      if (scale >= 1 && file.size <= 1.8 * 1024 * 1024) {
        return file
      }
      const w = Math.max(1, Math.round(img.width * scale))
      const h = Math.max(1, Math.round(img.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return file
      ctx.drawImage(img, 0, 0, w, h)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', 0.88)
      )
      if (!blob || blob.size >= file.size) return file
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload'
      return new File([blob], `${baseName}.webp`, { type: 'image/webp' })
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  } catch {
    return file
  }
}

export default function AdminPage() {
  const {
    user,
    branding,
    updateBranding,
    resetBranding,
    products,
    addProduct,
    editProduct,
    deleteProduct,
    orders,
    updateOrderStatus,
    updateOrderPaymentStatus,
    refreshOrders,
    deliverySettings,
    updateDeliverySettings,
    availableCoupons,
    addCoupon,
    deleteCoupon,
    showToast,
    triggerGlobalLoader,
  } = useMarketplace()

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return window.localStorage.getItem('ateliernp-admin-authenticated') === 'true'
      } catch {
        return false
      }
    }
    return false
  })
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const auth = window.localStorage.getItem('ateliernp-admin-authenticated') === 'true'
        // A customer session must not automatically enter admin without verified admin role
        const isRegularCustomer = user && user.role === 'customer'
        if (isRegularCustomer) {
          setIsAuthenticated(false)
        } else {
          setIsAuthenticated(auth)
        }
      } catch {
        setIsAuthenticated(false)
      }
      setAuthChecked(true)
    }
  }, [user])

  useEffect(() => {
    if (isAuthenticated && refreshOrders) {
      refreshOrders()
    }
  }, [isAuthenticated, refreshOrders])

  const handleAdminLogout = () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('ateliernp-admin-authenticated')
        window.localStorage.removeItem('ateliernp-admin-user')
        window.localStorage.removeItem('ateliernp-auth-v2')
      } catch {}
    }
    triggerGlobalLoader({
      mode: 'admin_signout',
      title: 'Executive Sign Out',
      subtitle: 'Terminating Administrative Session & Locking Vault',
      durationMs: 600,
      onComplete: () => {
        setIsAuthenticated(false)
        showToast({
          title: 'Admin Signed Out',
          message: 'Administrative session terminated safely.',
          type: 'info',
        })
      },
    })
  }

  // Tabs: 'overview' | 'products' | 'delivery' | 'branding' | 'orders' | 'coupons' | 'artisans'
  const [activeTab, setActiveTab] = useState('overview')
  const [adminWorld, setAdminWorld] = useState<'crafts' | 'aquarium'>('crafts')

  const handleAdminWorldSwitch = (world: 'crafts' | 'aquarium') => {
    setAdminWorld(world)
    setProductDepartment(world)
    setProductCategory('All')
  }

  // Regional Delivery Settings Form State
  const [deliveryForm, setDeliveryForm] = useState<RegionalDeliverySettings>(
    deliverySettings || DEFAULT_DELIVERY_SETTINGS
  )
  const [isSavingDelivery, setIsSavingDelivery] = useState(false)
  const [simulatedRegion, setSimulatedRegion] = useState<RegionKey>('north')

  useEffect(() => {
    if (deliverySettings?.regions) {
      setDeliveryForm(deliverySettings)
    }
  }, [deliverySettings])

  useEffect(() => {
    if (activeTab === 'orders' && refreshOrders) {
      refreshOrders()
    }
  }, [activeTab, refreshOrders])

  // Customer Website Reviews Moderation State
  const [customerReviews, setCustomerReviews] = useState<CustomerReview[]>([])
  const [isLoadingCustomerReviews, setIsLoadingCustomerReviews] = useState(false)
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [updatingReviewId, setUpdatingReviewId] = useState<string | null>(null)

  const fetchCustomerReviews = async () => {
    setIsLoadingCustomerReviews(true)
    try {
      const res = await fetch('/api/reviews?scope=admin', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (data?.success && Array.isArray(data.reviews)) {
          setCustomerReviews(data.reviews)
        }
      }
    } catch (err) {
      console.error('Failed to fetch customer reviews:', err)
    } finally {
      setIsLoadingCustomerReviews(false)
    }
  }

  useEffect(() => {
    if (isAuthenticated) {
      fetchCustomerReviews()
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isAuthenticated && activeTab === 'reviews') {
      fetchCustomerReviews()
    }
  }, [isAuthenticated, activeTab])

  const handleModerateReview = async (
    reviewId: string,
    status: 'pending' | 'approved' | 'rejected'
  ) => {
    setUpdatingReviewId(reviewId)
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reviewId, status }),
      })
      const data = await res.json()
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to update review')
      }
      setCustomerReviews(data.reviews)
      showToast({
        title:
          status === 'approved'
            ? 'Review Verified & Posted'
            : status === 'rejected'
            ? 'Review Rejected'
            : 'Moved to Pending',
        message:
          status === 'approved'
            ? 'Customer review is now live on the website.'
            : status === 'rejected'
            ? 'Review has been hidden from the website.'
            : 'Review moved back to pending verification.',
        type: status === 'approved' ? 'success' : 'info',
      })
    } catch (err: any) {
      showToast({
        title: 'Update Failed',
        message: err?.message || 'Could not update review status.',
        type: 'error',
      })
    } finally {
      setUpdatingReviewId(null)
    }
  }

  const handleDeleteCustomerReview = async (reviewId: string) => {
    setUpdatingReviewId(reviewId)
    try {
      const res = await fetch(`/api/reviews?id=${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Failed to delete review')
      }
      setCustomerReviews(data.reviews)
      showToast({
        title: 'Review Deleted',
        message: 'Review removed permanently.',
        type: 'info',
      })
    } catch (err: any) {
      showToast({
        title: 'Delete Failed',
        message: err?.message || 'Could not delete review.',
        type: 'error',
      })
    } finally {
      setUpdatingReviewId(null)
    }
  }

  const pendingReviewsCount = customerReviews.filter((r) => r.status === 'pending').length

  const handleSaveDeliveryCharges = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setIsSavingDelivery(true)
    try {
      await updateDeliverySettings(deliveryForm)
      showToast({
        title: 'Delivery Rates Synchronized',
        message: 'Regional delivery fees saved securely to database.',
        type: 'success',
      })
    } catch (err: any) {
      showToast({
        title: 'Save Failed',
        message: err.message || 'Could not save delivery settings.',
        type: 'error',
      })
    } finally {
      setIsSavingDelivery(false)
    }
  }

  const handleResetDeliveryCharges = () => {
    setDeliveryForm(DEFAULT_DELIVERY_SETTINGS)
    updateDeliverySettings(DEFAULT_DELIVERY_SETTINGS)
    showToast({
      title: 'Delivery Reset',
      message: 'Regional delivery fees reset to standard defaults.',
      type: 'info',
    })
  }

  const handleRegionFeeChange = (regKey: RegionKey, feeValue: string | number) => {
    const num = Math.max(0, Number(feeValue) || 0)
    setDeliveryForm((prev) => ({
      ...prev,
      regions: {
        ...prev.regions,
        [regKey]: {
          ...prev.regions[regKey],
          fee: num,
        },
      },
    }))
  }

  const handleRegionToggle = (regKey: RegionKey) => {
    setDeliveryForm((prev) => ({
      ...prev,
      regions: {
        ...prev.regions,
        [regKey]: {
          ...prev.regions[regKey],
          enabled: !prev.regions[regKey].enabled,
        },
      },
    }))
  }

  const handleRegionDaysChange = (regKey: RegionKey, days: string) => {
    setDeliveryForm((prev) => ({
      ...prev,
      regions: {
        ...prev.regions,
        [regKey]: {
          ...prev.regions[regKey],
          estimatedDays: days,
        },
      },
    }))
  }

  // Product Table Filters
  const [productSearch, setProductSearch] = useState('')
  const [productDepartment, setProductDepartment] = useState('All') // 'All' | 'crafts' | 'aquarium'
  const [productCategory, setProductCategory] = useState('All')
  const [catalogViewMode, setCatalogViewMode] = useState<'table' | 'grid'>('table')

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isSavingProduct, setIsSavingProduct] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [uploadingSlotsCount, setUploadingSlotsCount] = useState(0)
  const [isImagePreviewLoading, setIsImagePreviewLoading] = useState(false)
  const [isDraggingImage, setIsDraggingImage] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [isCustomCategory, setIsCustomCategory] = useState(false)
  const [customCategoryInput, setCustomCategoryInput] = useState('')
  const productFileInputRef = useRef<HTMLInputElement>(null)

  interface ProductFormState {
    title: string
    department: string
    category: string
    subCategory: string
    price: string
    description: string
    image: string
    images: string[]
    stock: number
    badges: string[]
    aquaticSpecs?: AquaticSpecs
  }

  const [productForm, setProductForm] = useState<ProductFormState>({
    title: '',
    department: 'aquarium',
    category: aquariumCategories[0],
    subCategory: '',
    price: '899',
    description: '',
    image: '',
    images: [],
    stock: 20,
    badges: ['Live Arrival Guarantee', 'In Stock'],
    aquaticSpecs: {
      careLevel: 'Easy',
      waterType: 'Freshwater',
      temperament: 'Peaceful',
      tankSize: '30 Liters+',
      diet: 'High-protein pellets & flakes',
      liveArrivalGuarantee: true,
      dimensions: '',
    },
  })

  // BRANDING SETTINGS FORM STATE
  const [brandingForm, setBrandingForm] = useState<BrandingSettings>({
    siteName: branding?.siteName || DEFAULT_BRANDING.siteName,
    tagline: branding?.tagline || DEFAULT_BRANDING.tagline,
    logoType: branding?.logoType || DEFAULT_BRANDING.logoType,
    logoText: branding?.logoText || DEFAULT_BRANDING.logoText,
    logoImageUrl: branding?.logoImageUrl || DEFAULT_BRANDING.logoImageUrl,
    announcementText: branding?.announcementText || DEFAULT_BRANDING.announcementText,
    contactEmail: branding?.contactEmail || DEFAULT_BRANDING.contactEmail,
    contactPhone: branding?.contactPhone || DEFAULT_BRANDING.contactPhone,
    currency: branding?.currency || DEFAULT_BRANDING.currency,
    googleReviews: branding?.googleReviews || DEFAULT_BRANDING.googleReviews,
  })

  // Keep form in sync with context when branding changes
  useEffect(() => {
    if (branding) {
      setBrandingForm({
        siteName: branding.siteName || DEFAULT_BRANDING.siteName,
        tagline: branding.tagline || DEFAULT_BRANDING.tagline,
        logoType: branding.logoType || DEFAULT_BRANDING.logoType,
        logoText: branding.logoText || DEFAULT_BRANDING.logoText,
        logoImageUrl: branding.logoImageUrl || DEFAULT_BRANDING.logoImageUrl,
        announcementText: branding.announcementText || DEFAULT_BRANDING.announcementText,
        contactEmail: branding.contactEmail || DEFAULT_BRANDING.contactEmail,
        contactPhone: branding.contactPhone || DEFAULT_BRANDING.contactPhone,
        currency: branding.currency || DEFAULT_BRANDING.currency,
        googleReviews: branding.googleReviews || DEFAULT_BRANDING.googleReviews,
      })
    }
  }, [branding])

  const [isSavingBranding, setIsSavingBranding] = useState(false)
  const [isUploadingLogo, setIsUploadingLogo] = useState(false)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  const [brandingSubTab, setBrandingSubTab] = useState<
    'identity' | 'logo' | 'announcement' | 'contact' | 'reviews'
  >('identity')
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')

  // Order Details Modal State
  const [selectedOrder, setSelectedOrder] = useState<any>(null)

  // Prevent background page double-scrolling when modal is open
  useEffect(() => {
    if (isProductModalOpen || selectedOrder) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prevOverflow
      }
    }
  }, [isProductModalOpen, selectedOrder])

  // New Coupon Form State
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent',
    value: 15,
    label: '15% Off Spring Festival',
  })

  const deferredProductSearch = useDeferredValue(productSearch)

  // Single-pass category index & O(1) lookup structures
  const { allCraftCategories, allAquariumCategories, aquariumCategorySet, categoryCounts } =
    useMemo(() => {
      const counts: Record<string, number> = {}
      const craftCats: string[] = [...craftCategories]
      const aquaCats: string[] = [...aquariumCategories]
      const craftSet = new Set<string>(craftCategories)
      const aquaSet = new Set<string>(aquariumCategories)

      for (const p of products as Product[]) {
        const cat = p.category
        if (!cat) continue
        counts[cat] = (counts[cat] || 0) + 1
        const isAqua = p.department === 'aquarium' || aquaSet.has(cat)
        if (isAqua) {
          if (!aquaSet.has(cat)) {
            aquaSet.add(cat)
            aquaCats.push(cat)
          }
        } else if (!craftSet.has(cat)) {
          craftSet.add(cat)
          craftCats.push(cat)
        }
      }

      return {
        allCraftCategories: craftCats,
        allAquariumCategories: aquaCats,
        aquariumCategorySet: aquaSet,
        categoryCounts: counts,
      }
    }, [products])

  const activeDepartmentCategories = useMemo(() => {
    return productForm.department === 'aquarium' ? allAquariumCategories : allCraftCategories
  }, [productForm.department, allAquariumCategories, allCraftCategories])

  // Filtered Products for Admin Table (deferred search keeps typing lag-free)
  const filteredProducts = useMemo(() => {
    const query = deferredProductSearch.trim().toLowerCase()
    return products.filter((p: Product) => {
      const isAqua = p.department === 'aquarium' || (!p.department && aquariumCategorySet.has(p.category)) || aquariumCategorySet.has(p.category)
      if (adminWorld === 'crafts' && isAqua) return false
      if (adminWorld === 'aquarium' && !isAqua) return false

      if (productCategory !== 'All' && p.category !== productCategory) return false

      if (!query) return true
      return [p.title, p.category, p.description, ...(p.badges || [])].some((field) =>
        field?.toLowerCase().includes(query)
      )
    })
  }, [products, adminWorld, productCategory, deferredProductSearch, aquariumCategorySet])

  // Analytics Metrics (Separate Accounting for Crafts & Aquatics)
  const metrics = useMemo(() => {
    const isAquaticItem = (item: any) =>
      item?.department === 'aquarium' || aquariumCategorySet.has(item?.category)

    let craftSales = 0
    let aquaticSales = 0
    const craftOrders: any[] = []
    const aquaticOrders: any[] = []

    for (const order of orders) {
      const items = Array.isArray(order.items) ? order.items : []
      let orderCraftSub = 0
      let orderAquaSub = 0
      let hasCraft = false
      let hasAqua = false

      for (const item of items) {
        const rawPrice =
          typeof item.price === 'string'
            ? parseFloat(item.price.replace(/[^0-9.]/g, ''))
            : Number(item.price) || 0
        const qty = Math.max(1, Number(item.quantity) || 1)
        const lineTotal = rawPrice * qty
        if (isAquaticItem(item)) {
          hasAqua = true
          orderAquaSub += lineTotal
        } else {
          hasCraft = true
          orderCraftSub += lineTotal
        }
      }

      const orderTotal = Number(order.total) || 0
      if (hasCraft && !hasAqua) {
        craftSales += orderTotal
        craftOrders.push(order)
      } else if (hasAqua && !hasCraft) {
        aquaticSales += orderTotal
        aquaticOrders.push(order)
      } else if (hasCraft && hasAqua) {
        const combinedSub = orderCraftSub + orderAquaSub
        if (combinedSub > 0) {
          craftSales += (orderTotal * orderCraftSub) / combinedSub
          aquaticSales += (orderTotal * orderAquaSub) / combinedSub
        } else {
          craftSales += orderTotal / 2
          aquaticSales += orderTotal / 2
        }
        craftOrders.push(order)
        aquaticOrders.push(order)
      } else {
        craftSales += orderTotal
        craftOrders.push(order)
      }
    }

    const totalSales = craftSales + aquaticSales
    const totalOrdersCount = orders.length
    const totalProductsCount = products.length

    const craftCount = products.filter(
      (p: Product) => p.department === 'crafts' || (!p.department && !allAquariumCategories.includes(p.category))
    ).length
    const aquaticCount = products.filter(
      (p: Product) => p.department === 'aquarium' || allAquariumCategories.includes(p.category)
    ).length

    const avgOrderVal = totalOrdersCount > 0 ? totalSales / totalOrdersCount : 0
    return {
      totalSales,
      craftSales,
      aquaticSales,
      totalOrdersCount,
      craftOrdersCount: craftOrders.length,
      aquaticOrdersCount: aquaticOrders.length,
      craftOrders,
      aquaticOrders,
      totalProductsCount,
      craftCount,
      aquaticCount,
      avgOrderVal,
    }
  }, [orders, products, allAquariumCategories])

  // Handlers for Products
  const openAddProductModal = (initialDept: string = 'aquarium', initialCat?: string) => {
    setEditingProduct(null)
    const isAquarium = initialDept === 'aquarium'
    const deptCats = isAquarium ? allAquariumCategories : allCraftCategories
    const chosenCat =
      initialCat && initialCat !== 'All'
        ? initialCat
        : deptCats[0] || (isAquarium ? aquariumCategories[0] : craftCategories[0])

    setIsCustomCategory(false)
    setCustomCategoryInput('')
    setIsImagePreviewLoading(false)
    setImageUrlInput('')
    setUploadingSlotsCount(0)
    setProductForm({
      title: '',
      department: isAquarium ? 'aquarium' : 'crafts',
      category: chosenCat,
      subCategory: '',
      price: isAquarium ? '899' : '499',
      description: '',
      image: '',
      images: [],
      stock: 25,
      badges: isAquarium ? ['Live Arrival Guarantee', 'In Stock'] : ['Handmade', 'New'],
      aquaticSpecs: {
        careLevel: 'Easy',
        waterType: 'Freshwater',
        temperament: 'Peaceful',
        tankSize: '30 Liters+',
        diet: 'High-protein pellets & flakes',
        liveArrivalGuarantee: true,
        dimensions: '',
      },
    })
    setIsProductModalOpen(true)
  }

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product)
    const isAquarium =
      product.department === 'aquarium' || aquariumCategories.includes(product.category)
    const deptCats = isAquarium ? allAquariumCategories : allCraftCategories
    const isCustom = !deptCats.includes(product.category)

    setIsCustomCategory(isCustom)
    setCustomCategoryInput(isCustom ? product.category : '')
    setIsImagePreviewLoading(false)
    setImageUrlInput('')
    setUploadingSlotsCount(0)

    const existingImages = Array.from(
      new Set(
        [product.image, ...(Array.isArray(product.images) ? product.images : [])]
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      )
    ).slice(0, 5)

    setProductForm({
      title: product.title,
      department: isAquarium ? 'aquarium' : 'crafts',
      category: product.category,
      subCategory: product.subCategory || '',
      price: String(product.price).replace(/[^0-9.]/g, ''),
      description: product.description || '',
      image: existingImages[0] || '',
      images: existingImages,
      stock: product.stock !== undefined ? product.stock : 20,
      badges: product.badges || ['In Stock'],
      aquaticSpecs: product.aquaticSpecs || {
        careLevel: 'Easy',
        waterType: 'Freshwater',
        temperament: 'Peaceful',
        tankSize: '30 Liters+',
        diet: 'High-protein pellets',
        liveArrivalGuarantee: true,
        dimensions: '',
      },
    })
    setIsProductModalOpen(true)
  }

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSavingProduct) return

    const pendingUrl = imageUrlInput.trim()
    const normalizedImages = Array.from(
      new Set(
        [...(productForm.images || []), ...(pendingUrl ? [pendingUrl] : []), productForm.image]
          .map((u) => String(u || '').trim())
          .filter(Boolean)
      )
    ).slice(0, 5)

    if (normalizedImages.length < 1) {
      showToast({
        title: 'Product Image Required',
        message: 'Minimum 1 product image is required (maximum 5 allowed).',
        type: 'error',
      })
      return
    }

    setIsSavingProduct(true)
    try {
      const resolvedCat = isCustomCategory
        ? (customCategoryInput.trim() || productForm.category.trim() || 'General')
        : productForm.category.trim()

      const isAquariumDept =
        productForm.department === 'aquarium' || aquariumCategories.includes(resolvedCat)

      const finalProduct: any = {
        ...productForm,
        image: normalizedImages[0],
        images: normalizedImages,
        department: isAquariumDept ? 'aquarium' : 'crafts',
        category: resolvedCat,
        subCategory: productForm.subCategory.trim() || resolvedCat,
        aquaticSpecs: isAquariumDept ? productForm.aquaticSpecs : undefined,
      }

      if (editingProduct) {
        await editProduct(editingProduct.id, finalProduct)
      } else {
        await addProduct(finalProduct)
      }
      setIsProductModalOpen(false)
      setEditingProduct(null)
    } catch (err) {
      console.error('Failed to save product:', err)
      showToast({
        title: 'Save Failed',
        message: 'Could not save product. Please try again.',
        type: 'error',
      })
    } finally {
      setIsSavingProduct(false)
    }
  }

  const MAX_PRODUCT_IMAGES = 5

  const uploadSingleFileToCloudinary = useCallback(async (rawFile: File): Promise<string> => {
    const file = await optimizeImageFileIfNeeded(rawFile)
    let data: any = null
    // 1. Try standard multipart FormData upload
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })
      if (res.ok) {
        data = await res.json()
      }
    } catch (uploadErr) {
      console.warn('Multipart upload attempt failed, falling back to dataUrl:', uploadErr)
    }

    // 2. Fallback to base64 dataUrl if multipart fails
    if (!data?.success) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })

      const res2 = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      })
      if (res2.ok) {
        data = await res2.json()
      }
    }

    if (data?.success && data?.url) {
      return String(data.url)
    }
    throw new Error(data?.error || 'Upload failed. Please check file format.')
  }, [])

  const uploadProductImageFiles = async (fileList: FileList | File[]) => {
    const incomingFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (incomingFiles.length === 0) {
      showToast({
        title: 'Invalid File',
        message: 'Please select valid image files (PNG, JPG, WEBP).',
        type: 'error',
      })
      return
    }

    const remainingSlots = MAX_PRODUCT_IMAGES - productForm.images.length
    if (remainingSlots <= 0) {
      showToast({
        title: 'Maximum 5 Images Allowed',
        message: 'Remove an existing photo before adding a new one.',
        type: 'info',
      })
      return
    }

    const filesToUpload = incomingFiles.slice(0, remainingSlots)
    if (incomingFiles.length > remainingSlots) {
      showToast({
        title: 'Limit Reached (Max 5)',
        message: `Uploading ${filesToUpload.length} photo(s) to fit the 5-photo limit.`,
        type: 'info',
      })
    }

    setIsUploadingImage(true)
    setUploadingSlotsCount(filesToUpload.length)
    setIsImagePreviewLoading(true)

    let uploadedCount = 0
    try {
      await Promise.allSettled(
        filesToUpload.map(async (file) => {
          try {
            const uploadedUrl = await uploadSingleFileToCloudinary(file)
            uploadedCount += 1
            setProductForm((prev) => {
              if (prev.images.length >= MAX_PRODUCT_IMAGES) return prev
              const nextImages = Array.from(new Set([...prev.images, uploadedUrl])).slice(
                0,
                MAX_PRODUCT_IMAGES
              )
              return {
                ...prev,
                image: nextImages[0] || '',
                images: nextImages,
              }
            })
          } catch (err: any) {
            showToast({
              title: 'Upload Failed',
              message: err?.message || `Could not upload ${file.name}.`,
              type: 'error',
            })
          } finally {
            setUploadingSlotsCount((c) => Math.max(0, c - 1))
          }
        })
      )

      if (uploadedCount > 0) {
        showToast({
          title: uploadedCount > 1 ? `${uploadedCount} Images Uploaded` : 'Image Uploaded',
          message: 'Photos saved to Cloudinary CDN.',
          type: 'success',
        })
      }
    } finally {
      setIsUploadingImage(false)
      setUploadingSlotsCount(0)
      setIsImagePreviewLoading(false)
    }
  }

  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    await uploadProductImageFiles(files)
    if (e.target) e.target.value = ''
  }

  const handleProductImageDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingImage(false)
    if (isUploadingImage) return
    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      await uploadProductImageFiles(files)
    }
  }

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (productForm.images.length >= MAX_PRODUCT_IMAGES) {
      showToast({
        title: 'Maximum 5 Images Allowed',
        message: 'Remove one photo to add another URL.',
        type: 'info',
      })
      return
    }
    if (productForm.images.includes(trimmed)) {
      setImageUrlInput('')
      return
    }
    const nextImages = [...productForm.images, trimmed].slice(0, MAX_PRODUCT_IMAGES)
    setIsImagePreviewLoading(true)
    setProductForm((prev) => ({
      ...prev,
      image: nextImages[0] || '',
      images: nextImages,
    }))
    setImageUrlInput('')
  }

  const handleRemoveImageAt = (index: number) => {
    setProductForm((prev) => {
      const nextImages = prev.images.filter((_, i) => i !== index)
      return {
        ...prev,
        image: nextImages[0] || '',
        images: nextImages,
      }
    })
  }

  const handleSetCoverImage = (index: number) => {
    if (index <= 0 || index >= productForm.images.length) return
    setProductForm((prev) => {
      const chosen = prev.images[index]
      const rest = prev.images.filter((_, i) => i !== index)
      const nextImages = [chosen, ...rest]
      return {
        ...prev,
        image: nextImages[0] || '',
        images: nextImages,
      }
    })
  }

  // Handlers for Branding Settings
  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingBranding(true)
    try {
      await updateBranding(brandingForm)
    } finally {
      setIsSavingBranding(false)
    }
  }

  const handleResetBranding = async () => {
    if (confirm('Are you sure you want to restore default branding settings?')) {
      await resetBranding()
      setBrandingForm(DEFAULT_BRANDING)
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploadingLogo(true)
    try {
      let data: any = null
      // 1. Try standard multipart FormData upload
      try {
        const formData = new FormData()
        formData.append('file', file)
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })
        if (res.ok) {
          data = await res.json()
        }
      } catch (uploadErr) {
        console.warn('Multipart logo upload attempt failed, falling back to dataUrl:', uploadErr)
      }

      // 2. If multipart upload failed or returned unsuccess, fallback to base64
      if (!data?.success) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(file)
        })

        const res2 = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl }),
        })
        if (res2.ok) {
          data = await res2.json()
        }
      }

      if (data?.success && data?.url) {
        setBrandingForm((prev) => ({
          ...prev,
          logoImageUrl: data.url,
          logoType: prev.logoType === 'icon' ? 'image' : prev.logoType,
        }))
        showToast({
          title: 'Logo Uploaded',
          message: 'New website logo uploaded. Click "Save Branding Settings" to commit.',
          type: 'success',
        })
      } else {
        throw new Error(data?.error || 'Upload failed')
      }
    } catch (err: any) {
      showToast({
        title: 'Logo Upload Error',
        message: err.message || 'Could not upload logo image.',
        type: 'error',
      })
    } finally {
      setIsUploadingLogo(false)
      if (e.target) e.target.value = ''
    }
  }

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCoupon.code.trim()) return
    addCoupon(newCoupon)
    setNewCoupon({ code: '', type: 'percent', value: 15, label: '' })
  }

  if (!authChecked) {
    return null
  }

  if (!isAuthenticated) {
    return <AdminLoginForm onLoginSuccess={() => setIsAuthenticated(true)} />
  }

  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#141210]">
      {/* Top Admin Header with Dynamic Branding */}
      <header className="sticky top-0 z-40 border-b border-[rgba(122,91,50,0.2)] bg-[#FCF9F4] shadow-xs">
        <div className="section-shell flex h-16 sm:h-20 items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
            <Link
              href="/"
              title="Return to Public Storefront"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FAF6EF] p-2 sm:px-3.5 sm:py-2 text-xs font-bold text-[#141210] shadow-xs transition hover:bg-[#EFE8DC] hover:border-[#8C6834] shrink-0 active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 text-[#7A5B32]" />
              <span className="hidden md:inline">Storefront</span>
            </Link>

            <div className="hidden h-5 w-px bg-[rgba(122,91,50,0.22)] sm:block shrink-0" />

            {/* Dynamic Branding Display in Admin Header */}
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              {branding?.logoImageUrl && (branding.logoType === 'image' || branding.logoType === 'both') ? (
                <div className="relative h-8 w-8 sm:h-10 sm:w-10 shrink-0 rounded-full overflow-hidden border border-[#B68D52]/50 bg-[#F5F0E8] shadow-xs">
                  <img
                    src={branding.logoImageUrl}
                    alt={branding.siteName}
                    className="h-full w-full rounded-full object-cover object-center scale-[1.16]"
                  />
                </div>
              ) : (
                <span className="grid h-8 w-8 sm:h-10 sm:w-10 place-items-center rounded-full bg-[#FCF9F4] text-xs sm:text-sm font-black text-[#141210] shadow-xs border border-[#B68D52]/50 shrink-0">
                  {branding?.logoText && branding.logoText !== 'NP' ? branding.logoText : <NpMonogramSvg className="h-4 w-auto text-[#141210]" />}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm sm:text-lg lg:text-xl font-bold leading-tight text-[#141210] truncate">
                    <BrandTitle siteName={branding?.siteName || 'NP Atelier'} />
                  </h1>
                  <span className="rounded-md border border-[rgba(122,91,50,0.28)] bg-[#EFE8DC] px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-[#7A5B32] shrink-0">
                    Admin
                  </span>
                </div>
                <p className="hidden sm:block text-[10px] font-bold uppercase tracking-wider text-[#5C4D3C] truncate mt-0.5">
                  {adminWorld === 'aquarium' ? 'Acquario Tropicale • Living Waters Console' : 'NP Atelier • Handmade Crafts Console'}
                </p>
              </div>
            </div>

            {/* Desktop World Switcher Pill in Admin Navbar */}
            <div className="hidden lg:flex items-center rounded-full border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] p-1 shadow-inner ml-2">
              <button
                type="button"
                onClick={() => handleAdminWorldSwitch('crafts')}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  adminWorld === 'crafts'
                    ? 'bg-[#D4AF78] text-[#141210] shadow-xs border border-[#B68D52]'
                    : 'text-[#5C4D3C] hover:text-[#141210]'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Crafts ({metrics.craftCount})</span>
              </button>
              <button
                type="button"
                onClick={() => handleAdminWorldSwitch('aquarium')}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  adminWorld === 'aquarium'
                    ? 'bg-cyan-700 text-white shadow-xs border border-cyan-800'
                    : 'text-[#5C4D3C] hover:text-cyan-800'
                }`}
              >
                <Fish className="h-3.5 w-3.5" />
                <span>Fish &amp; Aquatics ({metrics.aquaticCount})</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              className={`hidden rounded-2xl border px-3.5 py-1.5 text-right xl:block ${
                adminWorld === 'aquarium'
                  ? 'border-cyan-600/25 bg-cyan-50/70'
                  : 'border-[rgba(122,91,50,0.22)] bg-[#FAF6EF]'
              }`}
            >
              <p className="text-[9px] font-bold uppercase tracking-wider text-[#5C4D3C]">
                {adminWorld === 'aquarium' ? 'Aquatics Sales' : 'Crafts Sales'}
              </p>
              <p className={`text-xs sm:text-sm font-extrabold ${adminWorld === 'aquarium' ? 'text-cyan-800' : 'text-[#7A5B32]'}`}>
                ₹{(adminWorld === 'aquarium' ? metrics.aquaticSales : metrics.craftSales).toFixed(0)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openAddProductModal(adminWorld)}
              className={`inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-full px-3 sm:px-4 text-xs font-bold shadow-xs transition active:scale-95 shrink-0 cursor-pointer ${
                adminWorld === 'aquarium'
                  ? 'bg-cyan-700 hover:bg-cyan-800 text-white border border-cyan-800'
                  : 'bg-[#D4AF78] hover:bg-[#E5C18A] text-[#141210] border border-[#B68D52]'
              }`}
              title={adminWorld === 'aquarium' ? 'Add Aquatic Specimen' : 'Add Artisan Craft'}
            >
              {adminWorld === 'aquarium' ? <Fish className="h-3.5 w-3.5 text-cyan-200" /> : <Plus className="h-4 w-4" />}
              <span className="hidden sm:inline">{adminWorld === 'aquarium' ? 'Add Aquatic' : 'Add Craft'}</span>
            </button>

            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex h-8 sm:h-9 items-center justify-center gap-1.5 rounded-full border border-rose-600/30 bg-rose-50 px-2.5 sm:px-3 text-xs font-bold text-rose-700 shadow-xs transition hover:bg-rose-100 hover:border-rose-600/50 active:scale-95 shrink-0 cursor-pointer"
              title="Sign out of admin session"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet World Switcher Bar */}
        <div className="lg:hidden border-t border-[rgba(122,91,50,0.14)] bg-[#FAF6EF] px-4 py-2">
          <div className="flex items-center gap-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleAdminWorldSwitch('crafts')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
                adminWorld === 'crafts'
                  ? 'bg-[#D4AF78] text-[#141210] shadow-xs border border-[#B68D52]'
                  : 'bg-[#FCF9F4] text-[#5C4D3C] border border-[rgba(122,91,50,0.2)]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Crafts ({metrics.craftCount})</span>
            </button>
            <button
              type="button"
              onClick={() => handleAdminWorldSwitch('aquarium')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-bold transition cursor-pointer ${
                adminWorld === 'aquarium'
                  ? 'bg-cyan-700 text-white shadow-xs border border-cyan-800'
                  : 'bg-[#FCF9F4] text-[#5C4D3C] border border-[rgba(122,91,50,0.2)]'
              }`}
            >
              <Fish className="h-3.5 w-3.5" />
              <span>Fish &amp; Aquatics ({metrics.aquaticCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Admin Content */}
      <div className="section-shell py-6 sm:py-8">
        {/* Navigation Tabs - Sleek Editorial Underline Rail */}
        <div className="mb-7 sm:mb-9 flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar scroll-smooth -mx-2 px-2 sm:mx-0 sm:px-0 border-b border-[rgba(122,91,50,0.2)]">
          {[
            { id: 'overview', label: 'Executive Analytics', icon: LayoutDashboard },
            {
              id: 'products',
              label:
                adminWorld === 'aquarium'
                  ? `Fish & Aquatics (${metrics.aquaticCount})`
                  : `Crafts Catalog (${metrics.craftCount})`,
              icon: adminWorld === 'aquarium' ? Fish : Palette,
            },
            {
              id: 'orders',
              label:
                adminWorld === 'aquarium'
                  ? `Aquatic Orders (${metrics.aquaticOrdersCount})`
                  : `Craft Orders (${metrics.craftOrdersCount})`,
              icon: PackageCheck,
            },
            { id: 'delivery', label: 'Regional Delivery', icon: Truck },
            { id: 'branding', label: 'Branding Settings', icon: Sparkles },
            {
              id: 'reviews',
              label:
                pendingReviewsCount > 0
                  ? `Customer Reviews (${pendingReviewsCount} new)`
                  : 'Customer Reviews',
              icon: Star,
            },
            { id: 'coupons', label: 'Promos & Coupons', icon: Tag },
            { id: 'artisans', label: adminWorld === 'aquarium' ? 'Master Aquarists' : 'Artisan Makers', icon: Users },
          ].map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3.5 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:text-[#141210] ${
                  isActive
                    ? 'text-[#141210]'
                    : 'text-[#5C4D3C] hover:text-[#141210]'
                }`}
              >
                <tab.icon
                  className={`h-3.5 w-3.5 ${
                    isActive
                      ? adminWorld === 'aquarium'
                        ? 'text-cyan-700'
                        : 'text-[#7A5B32]'
                      : 'text-[#7A5B32]/70'
                  }`}
                />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="adminNavRailActivePill"
                    className={`absolute bottom-0 left-0 right-0 h-[2px] ${
                      adminWorld === 'aquarium' ? 'bg-cyan-700' : 'bg-[#7A5B32]'
                    }`}
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: OVERVIEW & ANALYTICS (STRICTLY SCOPED TO ACTIVE ADMIN WORLD) */}
        {/* ========================================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {adminWorld === 'crafts' ? (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[rgba(122,91,50,0.2)] pb-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#7A5B32]">
                    Handmade Atelier • Executive Analytics
                  </p>
                  <h3 className="mt-1 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                    NP Atelier — Handmade Crafts
                  </h3>
                  <p className="text-xs text-[#5C4D3C] mt-0.5">
                    Dedicated revenue, orders &amp; inventory accounting for Crafts Studio
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A5B32] hover:text-[#141210] underline underline-offset-4 transition cursor-pointer"
                >
                  <span>Manage Crafts ({metrics.craftCount}) →</span>
                </button>
              </div>

              {/* Unboxed Horizontal KPI Ledger */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[rgba(122,91,50,0.2)] border-b border-[rgba(122,91,50,0.2)] pb-6">
                <div className="py-3 sm:py-1 sm:pr-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Crafts Revenue</span>
                    <IndianRupee className="h-4 w-4 text-[#7A5B32]" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">₹{metrics.craftSales.toFixed(0)}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#7A5B32]">Separate Craft Account</p>
                </div>

                <div className="py-3 sm:py-1 sm:px-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Crafts Orders</span>
                    <PackageCheck className="h-4 w-4 text-rose-700" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">{metrics.craftOrdersCount}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#5C4D3C]">Craft fulfillment</p>
                </div>

                <div className="py-3 sm:py-1 sm:pl-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Crafts Catalog</span>
                    <Palette className="h-4 w-4 text-[#7A5B32]" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">{metrics.craftCount} Crafts</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#5C4D3C]">{allCraftCategories.length} Categories</p>
                </div>
              </div>

              {/* Craft Categories & Craft Recent Orders (Open Two-Column Split with Divider) */}
              <div className="grid gap-8 lg:gap-0 lg:grid-cols-[1.05fr_0.95fr] lg:divide-x lg:divide-[rgba(122,91,50,0.2)]">
                <div className="lg:pr-8">
                  <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.18)] pb-2.5 mb-4">
                    <h4 className="font-tagline text-lg font-bold text-[#141210]">
                      Crafts Category Distribution
                    </h4>
                    <span className="text-xs font-bold text-[#7A5B32]">{metrics.craftCount} Items</span>
                  </div>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 sidebar-scroller">
                    {allCraftCategories.map((cat) => {
                      const count = categoryCounts[cat] || 0
                      const pct = metrics.craftCount > 0 ? Math.round((count / metrics.craftCount) * 100) : 0
                      return (
                        <div key={cat}>
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-[#141210]">{cat}</span>
                            <span className="text-[#7A5B32] font-bold">{count} items ({pct}%)</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#D4AF78] to-[#B68D52]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="lg:pl-8">
                  <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.18)] pb-2.5 mb-3">
                    <h4 className="font-tagline text-lg font-bold text-[#141210]">
                      Recent Crafts Orders
                    </h4>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-bold text-[#7A5B32] hover:text-[#141210] cursor-pointer"
                    >
                      View All ({metrics.craftOrdersCount})
                    </button>
                  </div>
                  <div className="divide-y divide-[rgba(122,91,50,0.14)]">
                    {metrics.craftOrders.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#5C4D3C]">
                        <Package className="mx-auto h-6 w-6 text-[#7A5B32]/60 mb-1.5" />
                        <p className="font-semibold text-[#141210]">No craft orders yet</p>
                      </div>
                    ) : (
                      metrics.craftOrders.slice(0, 4).map((order: any) => (
                        <div
                          key={order.orderId}
                          onClick={() => setSelectedOrder(order)}
                          className="flex cursor-pointer items-center justify-between py-3 transition hover:opacity-75"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#141210]">{order.orderId}</span>
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-[#7A5B32]">
                                {order.status}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#5C4D3C]">
                              {order.customer?.fullName || 'Customer'} • {order.items?.length || 1} item(s)
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-extrabold text-[#7A5B32]">₹{order.total?.toFixed(0)}</span>
                            <p className="text-[10px] text-[#5C4D3C]">{order.date}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
            ) : (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-cyan-700/20 pb-5">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-800">
                    Living Waters • Executive Analytics
                  </p>
                  <h3 className="mt-1 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                    Acquario Tropicale — Fish &amp; Aquatics
                  </h3>
                  <p className="text-xs text-[#5C4D3C] mt-0.5">
                    Dedicated revenue, orders &amp; live inventory accounting for Aquatics Division
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-800 hover:text-[#141210] underline underline-offset-4 transition cursor-pointer"
                >
                  <span>Manage Fish &amp; Aquatics ({metrics.aquaticCount}) →</span>
                </button>
              </div>

              {/* Unboxed Aquatic KPI Ledger */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-cyan-700/20 border-b border-cyan-700/20 pb-6">
                <div className="py-3 sm:py-1 sm:pr-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Aquatics Revenue</span>
                    <IndianRupee className="h-4 w-4 text-emerald-700" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">₹{metrics.aquaticSales.toFixed(0)}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-cyan-700">Separate Aquatic Account</p>
                </div>

                <div className="py-3 sm:py-1 sm:px-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Aquatics Orders</span>
                    <PackageCheck className="h-4 w-4 text-cyan-800" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">{metrics.aquaticOrdersCount}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-cyan-700">Live oxygen dispatch</p>
                </div>

                <div className="py-3 sm:py-1 sm:pl-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-[#5C4D3C]">Aquatics Catalog</span>
                    <Fish className="h-4 w-4 text-teal-700" />
                  </div>
                  <p className="mt-2 font-tagline text-3xl font-bold text-[#141210]">{metrics.aquaticCount} Aquatics</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-teal-700">{allAquariumCategories.length} Categories</p>
                </div>
              </div>

              {/* Aquatic Categories & Recent Orders (Open Two-Column with Divider) */}
              <div className="grid gap-8 lg:gap-0 lg:grid-cols-[1.05fr_0.95fr] lg:divide-x lg:divide-cyan-700/20">
                <div className="lg:pr-8">
                  <div className="flex items-center justify-between border-b border-cyan-700/20 pb-2.5 mb-4">
                    <h4 className="font-tagline text-lg font-bold text-[#141210]">
                      Aquatics Category Distribution
                    </h4>
                    <span className="text-xs font-bold text-cyan-800">{metrics.aquaticCount} Items</span>
                  </div>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 sidebar-scroller">
                    {allAquariumCategories.map((cat) => {
                      const count = categoryCounts[cat] || 0
                      const pct = metrics.aquaticCount > 0 ? Math.round((count / metrics.aquaticCount) * 100) : 0
                      return (
                        <div key={cat}>
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-[#141210]">{cat}</span>
                            <span className="text-cyan-800 font-bold">{count} items ({pct}%)</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE8DC]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-600"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="lg:pl-8">
                  <div className="flex items-center justify-between border-b border-cyan-700/20 pb-2.5 mb-3">
                    <h4 className="font-tagline text-lg font-bold text-[#141210]">
                      Recent Aquatics Orders
                    </h4>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-bold text-cyan-800 hover:text-[#141210] cursor-pointer"
                    >
                      View All ({metrics.aquaticOrdersCount})
                    </button>
                  </div>
                  <div className="divide-y divide-cyan-700/15">
                    {metrics.aquaticOrders.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#5C4D3C]">
                        <Fish className="mx-auto h-6 w-6 text-cyan-700/60 mb-1.5" />
                        <p className="font-semibold text-[#141210]">No aquatic orders yet</p>
                      </div>
                    ) : (
                      metrics.aquaticOrders.slice(0, 4).map((order: any) => (
                        <div
                          key={order.orderId}
                          onClick={() => setSelectedOrder(order)}
                          className="flex cursor-pointer items-center justify-between py-3 transition hover:opacity-75"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#141210]">{order.orderId}</span>
                              <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[9px] font-bold text-cyan-800">
                                {order.status}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#5C4D3C]">
                              {order.customer?.fullName || 'Customer'} • {order.items?.length || 1} item(s)
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-extrabold text-cyan-800">₹{order.total?.toFixed(0)}</span>
                            <p className="text-[10px] text-[#5C4D3C]">{order.date}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: CATALOG SECTION (STRICTLY SCOPED TO ACTIVE ADMIN WORLD) */}
        {/* ========================================================================= */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            {/* Editorial Studio Masthead Header (Unboxed) */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[rgba(122,91,50,0.2)]">
              <div className="space-y-1.5">
                <div
                  className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] ${
                    adminWorld === 'aquarium' ? 'text-cyan-800' : 'text-[#7A5B32]'
                  }`}
                >
                  {adminWorld === 'aquarium' ? <Fish className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5" />}
                  <span>
                    {adminWorld === 'aquarium'
                      ? 'Living Waters Catalog Workspace'
                      : 'Handmade Atelier Catalog Workspace'}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <h3 className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                    {adminWorld === 'aquarium'
                      ? 'Acquario Tropicale — Fish & Aquatics'
                      : 'NP Atelier — Handmade Crafts'}
                  </h3>
                  <span className="text-xs font-bold text-[#5C4D3C]">
                    ({adminWorld === 'aquarium' ? metrics.aquaticCount : metrics.craftCount} items)
                  </span>
                </div>
                <p className="text-xs text-[#5C4D3C]">
                  {adminWorld === 'aquarium'
                    ? 'Manage live exotic fish, aquascaping plants, and rimless tanks.'
                    : 'Manage handmade jewelry, botanical resin art, candles, and decor.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  openAddProductModal(
                    adminWorld,
                    productCategory !== 'All' ? productCategory : undefined
                  )
                }
                className="btn-primary text-xs py-3 px-6 whitespace-nowrap inline-flex items-center justify-center gap-2 shrink-0 shadow-sm cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {adminWorld === 'aquarium' ? 'Add Fish / Aquatic' : 'Add Craft Item'}
                </span>
              </button>
            </div>

            {/* Unified Hairline Command & View Bar */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-[rgba(122,91,50,0.18)] pb-4">
              <div className="relative flex-1 lg:max-w-lg">
                <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5B32]" />
                <input
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder={
                    adminWorld === 'aquarium'
                      ? 'Search fish, plants, tanks, or water specs...'
                      : 'Search crafts by title, material, or category...'
                  }
                  className="h-11 w-full rounded-none border-0 border-b border-[rgba(122,91,50,0.28)] bg-transparent pl-7 pr-8 text-xs sm:text-sm font-semibold text-[#141210] placeholder-[#5C4D3C]/55 outline-none focus:border-[#141210] transition"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => setProductSearch('')}
                    aria-label="Clear search"
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-[#5C4D3C] hover:text-[#141210] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4">
                <AtelierSelect
                  value={productCategory}
                  onChange={(val) => setProductCategory(val)}
                  size="sm"
                  variant="underline"
                  theme={adminWorld === 'aquarium' ? 'cyan' : 'craft'}
                  searchable={(adminWorld === 'aquarium' ? allAquariumCategories : allCraftCategories).length > 6}
                  searchPlaceholder="Search category..."
                  ariaLabel="Filter products by category"
                  className="w-full sm:w-auto min-w-[200px]"
                  options={[
                    {
                      value: 'All',
                      label: `All ${adminWorld === 'aquarium' ? 'Aquatic' : 'Craft'} Categories`,
                    },
                    ...(adminWorld === 'aquarium' ? allAquariumCategories : allCraftCategories).map((c) => ({
                      value: c,
                      label: c,
                    })),
                  ]}
                />

                {/* View Switcher: Table Ledger vs Visual Grid */}
                <div className="hidden md:flex items-center gap-1 border-b border-[rgba(122,91,50,0.28)] pb-1">
                  <button
                    type="button"
                    onClick={() => setCatalogViewMode('table')}
                    title="Editorial Ledger View"
                    className={`grid h-8 w-8 place-items-center rounded-full transition cursor-pointer ${
                      catalogViewMode === 'table'
                        ? 'bg-[#D4AF78] text-[#141210] font-bold'
                        : 'text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogViewMode('grid')}
                    title="Gallery Grid View"
                    className={`grid h-8 w-8 place-items-center rounded-full transition cursor-pointer ${
                      catalogViewMode === 'grid'
                        ? 'bg-[#D4AF78] text-[#141210] font-bold'
                        : 'text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Quick Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs -mx-2 px-2 sm:mx-0 sm:px-0">
              <span className="text-[10px] font-black text-[#7A5B32] uppercase tracking-[0.16em] shrink-0 flex items-center gap-1 pr-1">
                <Tag className="h-3 w-3 text-[#7A5B32]" /> Filter
              </span>
              <button
                type="button"
                onClick={() => setProductCategory('All')}
                className={`rounded-full px-3.5 py-1.5 font-bold whitespace-nowrap text-xs transition shrink-0 cursor-pointer ${
                  productCategory === 'All'
                    ? adminWorld === 'aquarium'
                      ? 'bg-cyan-700 text-white shadow-xs'
                      : 'bg-[#855A10] text-white shadow-xs'
                    : 'bg-[#EFE8DC]/75 text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210]'
                }`}
              >
                All ({adminWorld === 'aquarium' ? metrics.aquaticCount : metrics.craftCount})
              </button>
              {(productDepartment === 'crafts'
                ? allCraftCategories
                : productDepartment === 'aquarium'
                ? allAquariumCategories
                : Array.from(new Set([...allCraftCategories, ...allAquariumCategories]))
              ).map((cat) => {
                const count = categoryCounts[cat] || 0
                const isActive = productCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setProductCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 font-bold whitespace-nowrap text-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                      isActive
                        ? adminWorld === 'aquarium'
                          ? 'bg-cyan-700 text-white shadow-xs'
                          : 'bg-[#855A10] text-white shadow-xs'
                        : 'bg-[#EFE8DC]/75 text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210]'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive ? 'bg-white/25 text-white' : 'bg-[#FCF9F4] text-[#7A5B32]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Mobile Open Hairline List (< md) */}
            <div className="border-t border-b border-[rgba(122,91,50,0.2)] divide-y divide-[rgba(122,91,50,0.14)] md:hidden">
              {filteredProducts.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#5C4D3C]">
                  <Package className="mx-auto h-8 w-8 text-[#7A5B32]/60 mb-2" />
                  <p className="font-bold text-sm text-[#141210]">No matching products found</p>
                  <p className="mt-1 text-[11px]">Try adjusting your search query or department filter.</p>
                </div>
              ) : (
                filteredProducts.map((p: Product) => {
                  const isAqua = p.department === 'aquarium' || aquariumCategories.includes(p.category)
                  return (
                    <div key={p.id} className="py-4 space-y-2.5">
                      <div className="flex items-start gap-3">
                        <img
                          src={p.image}
                          alt={p.title}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            e.currentTarget.src = fallbackCraftImage
                          }}
                          className="h-16 w-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[9px] font-black uppercase tracking-wider shrink-0 ${
                                isAqua ? 'text-cyan-800' : 'text-[#7A5B32]'
                              }`}
                            >
                              {isAqua ? 'Aquatics' : 'Craft'}
                            </span>
                            <span className="text-[#5C4D3C]/50">•</span>
                            <span className="text-[10px] font-bold text-[#5C4D3C] truncate">
                              {p.category}
                            </span>
                          </div>
                          <h4 className="font-bold text-xs text-[#141210] truncate mt-1">
                            {p.title}
                          </h4>
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-extrabold text-sm text-[#141210]">
                              {p.price}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                                (p.stock ?? 20) > 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  (p.stock ?? 20) > 0 ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                              {p.stock ?? 25} in stock
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-[11px]">
                        <span className="text-[#5C4D3C] font-medium">
                          ★ {p.rating ?? 4.9} ({p.reviews ?? 12})
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            className="inline-flex items-center gap-1 font-bold text-[#141210] text-xs hover:opacity-70 cursor-pointer"
                          >
                            <Edit className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${p.title}"?`)) {
                                deleteProduct(p.id)
                              }
                            }}
                            className="inline-flex items-center gap-1 font-bold text-rose-700 text-xs hover:opacity-70 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Desktop Products View (>= md): Visual Gallery Grid OR Open Hairline Ledger */}
            {catalogViewMode === 'grid' ? (
              <div className="hidden md:grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full border-t border-b border-[rgba(122,91,50,0.2)] py-12 text-center text-xs text-[#5C4D3C]">
                    <Package className="mx-auto h-9 w-9 text-[#7A5B32]/60 mb-2" />
                    <p className="font-bold text-sm text-[#141210]">No matching products found</p>
                  </div>
                ) : (
                  filteredProducts.map((p: Product) => {
                    const isAqua = p.department === 'aquarium' || aquariumCategories.includes(p.category)
                    return (
                      <article
                        key={p.id}
                        className="group flex flex-col justify-between border-b border-[rgba(122,91,50,0.18)] pb-4 transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div>
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EDE4DD]">
                            <img
                              src={p.image}
                              alt={p.title}
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                e.currentTarget.src = fallbackCraftImage
                              }}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <span
                              className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-xs ${
                                isAqua
                                  ? 'bg-white/95 text-cyan-900'
                                  : 'bg-[#FCF9F4]/95 text-[#7A5B32]'
                              }`}
                            >
                              {isAqua ? 'Aquatics' : 'Craft'}
                            </span>
                            <span
                              className={`absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[9px] font-bold shadow-xs ${
                                (p.stock ?? 20) > 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  (p.stock ?? 20) > 0 ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                              {(p.stock ?? 25) > 0 ? `${p.stock ?? 25} left` : 'Out'}
                            </span>
                          </div>

                          <div className="mt-3 space-y-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A5B32] truncate">
                              {p.category}
                            </p>
                            <h4 className="font-bold text-sm text-[#141210] truncate">{p.title}</h4>
                            <div className="flex items-center justify-between pt-1">
                              <span className="font-tagline text-base font-bold text-[#141210]">
                                {p.price}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C4D3C]">
                                <Star className="h-3 w-3 fill-[#B68D52] text-[#B68D52]" />
                                {p.rating ?? 4.9} ({p.reviews ?? 1})
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[rgba(122,91,50,0.14)] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(p)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:text-[#7A5B32] transition cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            <span>Edit Item</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Delete "${p.title}"?`)) {
                                deleteProduct(p.id)
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 hover:text-rose-900 transition cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </article>
                    )
                  })
                )}
              </div>
            ) : (
              <div className="hidden md:block border-t border-b border-[rgba(122,91,50,0.2)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[rgba(122,91,50,0.2)] text-[10px] font-black uppercase tracking-[0.14em] text-[#5C4D3C]">
                      <tr>
                        <th className="py-3.5 pr-4">Product</th>
                        <th className="py-3.5 px-4">Department</th>
                        <th className="py-3.5 px-4">Category &amp; Subcategory</th>
                        <th className="py-3.5 px-4">Price</th>
                        <th className="py-3.5 px-4">Stock</th>
                        <th className="py-3.5 px-4">Rating</th>
                        <th className="py-3.5 pl-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(122,91,50,0.14)]">
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-xs text-[#5C4D3C]">
                            <Package className="mx-auto h-8 w-8 text-[#7A5B32]/60 mb-2" />
                            <p className="font-bold text-sm text-[#141210]">No matching products found</p>
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p: Product) => {
                          const isAqua = p.department === 'aquarium' || aquariumCategories.includes(p.category)
                          return (
                            <tr key={p.id} className="group transition hover:bg-[#FCF9F4]/70">
                              <td className="py-3.5 pr-4">
                                <div className="flex items-center gap-3.5">
                                  <img
                                    src={p.image}
                                    alt={p.title}
                                    loading="lazy"
                                    decoding="async"
                                    onError={(e) => {
                                      e.currentTarget.src = fallbackCraftImage
                                    }}
                                    className="h-12 w-12 rounded-xl object-cover shrink-0 transition-transform duration-200 group-hover:scale-105"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-bold text-[#141210] line-clamp-1 max-w-xs">{p.title}</p>
                                    <p className="line-clamp-1 max-w-xs text-[11px] text-[#5C4D3C] mt-0.5">
                                      {p.description}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`text-[10px] font-black uppercase tracking-wider ${
                                    isAqua ? 'text-cyan-800' : 'text-[#7A5B32]'
                                  }`}
                                >
                                  {isAqua ? 'Aquatics' : 'Craft'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-semibold text-[#141210] max-w-[180px] truncate" title={p.category}>
                                  {p.category}
                                </div>
                                {p.subCategory && p.subCategory !== p.category && (
                                  <div className="text-[10px] text-[#5C4D3C] flex items-center gap-1 mt-0.5 max-w-[180px] truncate">
                                    <Tag className="h-2.5 w-2.5 text-[#7A5B32] shrink-0" />
                                    <span className="truncate">{p.subCategory}</span>
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap text-sm font-extrabold text-[#141210]">{p.price}</td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                                    (p.stock ?? 20) > 0 ? 'text-emerald-700' : 'text-rose-700'
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      (p.stock ?? 20) > 0 ? 'bg-emerald-600' : 'bg-rose-600'
                                    }`}
                                  />
                                  {(p.stock ?? 25) > 0 ? `${p.stock ?? 25} in stock` : 'Out of stock'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap font-bold text-[#141210]">
                                <span className="inline-flex items-center gap-1">
                                  <Star className="h-3.5 w-3.5 fill-[#B68D52] text-[#B68D52]" />
                                  <span>{p.rating ?? 4.9}</span>
                                  <span className="text-[#5C4D3C] font-semibold">
                                    ({p.reviews ?? 1} {(p.reviews ?? 1) === 1 ? 'review' : 'reviews'})
                                  </span>
                                </span>
                              </td>
                              <td className="py-3.5 pl-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditProductModal(p)}
                                    title="Edit product"
                                    className="grid h-8 w-8 place-items-center rounded-full text-[#7A5B32] transition hover:bg-[#EFE8DC] hover:text-[#141210] cursor-pointer"
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Delete "${p.title}"?`)) {
                                        deleteProduct(p.id)
                                      }
                                    }}
                                    title="Delete product"
                                    className="grid h-8 w-8 place-items-center rounded-full text-rose-700 transition hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: ADMIN BRANDING SETTINGS (DYNAMIC NAME, LOGO UPLOAD & PERMANENCE) */}
        {/* ========================================================================= */}
        {activeTab === 'branding' && (
          <div className="space-y-6">
            {/* Top Bar with Live Store Link */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-4 sm:p-5 shadow-xs">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.22)] bg-[#EFE8DC] px-3 py-1 text-xs font-bold text-[#7A5B32] shadow-xs">
                  <Palette className="h-3.5 w-3.5 text-[#7A5B32]" />
                  <span>Real-Time Brand System</span>
                </div>
                <h3 className="mt-2 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                  Store Branding &amp; Identity Studio
                </h3>
                <p className="mt-1 text-xs text-[#5C4D3C] max-w-2xl leading-relaxed">
                  Categorized studio settings. Configure brand identity, logos, top ticker ribbons, and WhatsApp routing. All edits reflect in the live device simulator.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#FAF6EF] px-3.5 py-2 text-xs font-bold text-[#7A5B32] hover:bg-[#EFE8DC] hover:border-[#8C6834] transition shadow-xs shrink-0 cursor-pointer"
                >
                  <span>View Live Store</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Categorized Sub-Tabs Navigation Bar */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
              {[
                {
                  id: 'identity',
                  label: 'Identity & Currency',
                  short: 'Identity',
                  icon: Globe,
                  desc: 'Brand name, tagline & currency',
                },
                {
                  id: 'logo',
                  label: 'Logo & Brandmark',
                  short: 'Brandmark',
                  icon: Sparkles,
                  desc: 'Medallion badge & graphic logo',
                },
                {
                  id: 'announcement',
                  label: 'Announcement Ribbon',
                  short: 'Announcements',
                  icon: Tag,
                  desc: 'Top header sale ribbon & presets',
                },
                {
                  id: 'contact',
                  label: 'Support & WhatsApp',
                  short: 'WhatsApp & Line',
                  icon: Phone,
                  desc: 'Support email & 1-click orders',
                },
                {
                  id: 'reviews',
                  label: 'Google Reviews Sync',
                  short: 'Google Sync',
                  icon: Star,
                  desc: 'Auto-sync & 1-paste importer',
                },
              ].map((tab) => {
                const isActive = brandingSubTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBrandingSubTab(tab.id as any)}
                    className={`group relative p-3 sm:p-3.5 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                      isActive
                        ? 'border-[#B68D52] bg-gradient-to-br from-[#FCF9F4] via-[#FAF6EF] to-[#EFE8DC] ring-2 ring-[#B68D52]/35 shadow-sm'
                        : 'border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] hover:bg-[#FAF6EF] hover:border-[#B68D52]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div
                        className={`grid h-8 w-8 place-items-center rounded-xl transition ${
                          isActive
                            ? 'bg-[#141210] text-[#E5C18A] shadow-xs'
                            : 'bg-[#EFE8DC] text-[#7A5B32] group-hover:text-[#141210]'
                        }`}
                      >
                        <tab.icon className="h-4 w-4" />
                      </div>
                      {isActive ? (
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B8860B] opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#B8860B]" />
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#7A5B32] font-mono">0{['identity', 'logo', 'announcement', 'contact', 'reviews'].indexOf(tab.id) + 1}</span>
                      )}
                    </div>
                    <div>
                      <p className={`text-xs sm:text-sm font-bold truncate ${isActive ? 'text-[#141210]' : 'text-[#5C4D3C]'}`}>
                        {tab.label}
                      </p>
                      <p className="text-[11px] text-[#5C4D3C]/80 mt-0.5 hidden sm:block truncate">
                        {tab.desc}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Split Studio: Left = Active Sub-Tab Form, Right = Live Desktop / Mobile Switcher Preview */}
            <div className="grid gap-6 lg:gap-8 grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] items-start">
              {/* Left Column: Open-Canvas Settings Form with Vertical Divider */}
              <div className="space-y-6 lg:border-r lg:border-[rgba(122,91,50,0.2)] lg:pr-8">
                <form onSubmit={handleSaveBranding} className="space-y-6">
                  {/* SUB-TAB 1: CORE STORE IDENTITY & CURRENCY */}
                  {brandingSubTab === 'identity' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.2)] pb-3">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-[#7A5B32]" />
                          <h4 className="font-tagline text-sm font-bold uppercase tracking-wider text-[#141210]">
                            Store Identity &amp; Currency
                          </h4>
                        </div>
                        <span className="rounded-full bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5B32]">
                          Tab 1 of 4
                        </span>
                      </div>

                      <div className="space-y-4">
                        {/* Website Name */}
                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5">
                            Website / Brand Name <span className="text-rose-600">*</span>
                          </label>
                          <input
                            required
                            type="text"
                            value={brandingForm.siteName}
                            onChange={(e) => setBrandingForm({ ...brandingForm, siteName: e.target.value })}
                            placeholder="e.g. NP Atelier"
                            className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-sm font-bold text-[#141210] outline-none focus:border-[#8C6834] focus:ring-2 focus:ring-[#D4AF78]/25 shadow-xs transition"
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Appears in navbar, header logo, customer invoices, emails, metadata, and browser title.
                          </p>
                          {/* Quick brand name chips */}
                          <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] font-bold text-[#7A5B32] uppercase tracking-wider">Quick Suggestions:</span>
                            {['NP Atelier', 'NP Studio', 'Atelier Aquatics', 'The Artisan Collective'].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setBrandingForm({ ...brandingForm, siteName: n })}
                                className="rounded-lg border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] px-2 py-0.5 text-[10px] font-semibold text-[#5C4D3C] hover:bg-[#EFE8DC] hover:border-[#8C6834] hover:text-[#141210] transition cursor-pointer"
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Tagline / Subtitle */}
                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5">
                            Website Tagline / Subtitle
                          </label>
                          <input
                            type="text"
                            value={brandingForm.tagline}
                            onChange={(e) => setBrandingForm({ ...brandingForm, tagline: e.target.value })}
                            placeholder="e.g. Where elegance is handcrafted"
                            className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs sm:text-sm text-[#141210] outline-none focus:border-[#8C6834] focus:ring-2 focus:ring-[#D4AF78]/25 shadow-xs transition"
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Displays beneath the brand logo across hero sections, search headers, and footer cards.
                          </p>
                          {/* Quick tagline chips */}
                          <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] font-bold text-[#7A5B32] uppercase tracking-wider">Presets:</span>
                            {[
                              'Where elegance is handcrafted',
                              'Luxury Crafts & Exotic Aquatics',
                              'Handcrafted Art & Living Waters',
                            ].map((tg) => (
                              <button
                                key={tg}
                                type="button"
                                onClick={() => setBrandingForm({ ...brandingForm, tagline: tg })}
                                className="rounded-lg border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] px-2 py-0.5 text-[10px] font-semibold text-[#5C4D3C] hover:bg-[#EFE8DC] hover:border-[#8C6834] hover:text-[#141210] transition cursor-pointer"
                              >
                                {tg}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Store Currency */}
                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5">
                            Store Primary Currency
                          </label>
                          <AtelierSelect
                            value={brandingForm.currency || '₹'}
                            onChange={(val) => setBrandingForm({ ...brandingForm, currency: val })}
                            size="md"
                            ariaLabel="Store primary currency"
                            className="w-full"
                            options={[
                              { value: '₹', label: '₹ INR — Indian Rupee (Default)' },
                              { value: '$', label: '$ USD — US Dollar' },
                              { value: '€', label: '€ EUR — Euro' },
                              { value: '£', label: '£ GBP — British Pound' },
                              { value: 'AED', label: 'AED — United Arab Emirates Dirham' },
                              { value: '¥', label: '¥ JPY — Japanese Yen' },
                            ]}
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Applied automatically across all prices, cart summaries, and customer invoices.
                          </p>
                        </div>

                        {/* Direct UPI Payment (0% Fee) Settings */}
                        <div className="pt-3 border-t border-[rgba(122,91,50,0.18)] space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-bold text-[#141210] mb-1">
                                Merchant UPI ID (0% Fee Direct Pay)
                              </label>
                              <input
                                value={brandingForm.upiId || ''}
                                onChange={(e) => setBrandingForm({ ...brandingForm, upiId: e.target.value })}
                                placeholder="e.g. yourname@okicici or 9341297124@ybl"
                                className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-mono font-bold text-[#141210] outline-none focus:border-[#8C6834]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-[#141210] mb-1">
                                UPI Payee Display Name
                              </label>
                              <input
                                value={brandingForm.upiPayeeName || 'NP Atelier'}
                                onChange={(e) => setBrandingForm({ ...brandingForm, upiPayeeName: e.target.value })}
                                placeholder="NP Atelier"
                                className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-bold text-[#141210] outline-none focus:border-[#8C6834]"
                              />
                            </div>
                          </div>
                          <p className="text-[11px] text-[#5C4D3C]">
                            Used to auto-generate pre-filled UPI payment links &amp; QR codes when orders are confirmed.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 2: LOGO & BRANDMARK */}
                  {brandingSubTab === 'logo' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.2)] pb-3">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-[#7A5B32]" />
                          <h4 className="font-tagline text-sm font-bold uppercase tracking-wider text-[#141210]">
                            Logo &amp; Brandmark Studio
                          </h4>
                        </div>
                        <span className="rounded-full bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5B32]">
                          Tab 2 of 4
                        </span>
                      </div>

                      {/* Presentation Format Picker */}
                      <div>
                        <label className="block text-xs font-bold text-[#141210] mb-2">
                          Logo Presentation Format
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {[
                            {
                              id: 'icon',
                              label: 'Monogram Emblem',
                              desc: 'Gold circular medallion badge',
                              icon: Sparkles,
                            },
                            {
                              id: 'image',
                              label: 'Graphic Logo',
                              desc: 'Custom uploaded image/vector',
                              icon: ImageIcon,
                            },
                            {
                              id: 'both',
                              label: 'Icon + Graphic',
                              desc: 'Medallion badge & custom logo',
                              icon: Layers,
                            },
                          ].map((mode) => {
                            const isSelected = brandingForm.logoType === mode.id
                            return (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() => setBrandingForm({ ...brandingForm, logoType: mode.id as any })}
                                className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between cursor-pointer ${
                                  isSelected
                                    ? 'border-[#B68D52] bg-gradient-to-b from-[#FCF9F4] via-[#FAF3DE] to-[#EFE4C8] ring-2 ring-[#B68D52]/40 shadow-sm'
                                    : 'border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] hover:border-[#B68D52] hover:bg-[#EFE8DC]'
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1.5">
                                  <mode.icon
                                    className={`h-4 w-4 ${isSelected ? 'text-[#7A5B32]' : 'text-[#5C4D3C]'}`}
                                  />
                                  {isSelected && (
                                    <span className="h-2 w-2 rounded-full bg-[#7A5B32]" />
                                  )}
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-[#141210]">{mode.label}</p>
                                  <p className="text-[10px] text-[#5C4D3C] mt-0.5 leading-snug">{mode.desc}</p>
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      {/* Monogram Symbol Editor */}
                      {(brandingForm.logoType === 'icon' || brandingForm.logoType === 'both') && (
                        <div className="rounded-2xl border border-[#B68D52]/40 bg-gradient-to-b from-[#FCF9F4] to-[#EFE8DC] p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <label className="text-xs font-bold text-[#141210]">
                              Emblem Monogram Symbol (Up to 5 characters)
                            </label>
                            <span className="text-[10px] font-bold text-[#7A5B32] uppercase tracking-wider">
                              Live Medallion
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Live Medallion Badge */}
                            <div className="grid h-12 w-12 place-items-center rounded-full bg-[#F5F0E8] text-[#141210] border-2 border-[#B68D52] font-tagline text-base font-extrabold shadow-md shrink-0">
                              {brandingForm.logoText === 'NP' || !brandingForm.logoText ? <NpMonogramSvg className="h-5 w-auto text-[#141210]" /> : brandingForm.logoText}
                            </div>

                            {/* Symbol Input */}
                            <div className="flex-1">
                              <input
                                type="text"
                                maxLength={5}
                                value={brandingForm.logoText}
                                onChange={(e) => setBrandingForm({ ...brandingForm, logoText: e.target.value })}
                                placeholder="NP"
                                className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#FCF9F4] px-3.5 text-center sm:text-left text-base font-bold text-[#141210] outline-none focus:border-[#8C6834] focus:ring-2 focus:ring-[#D4AF78]/25 shadow-xs"
                              />
                            </div>
                          </div>

                          {/* Preset Chips */}
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A5B32] mb-1.5">
                              Curated Brand Monograms:
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {['NP', 'NPA', 'ATEL', 'LUX', 'ART', '✦NP'].map((sym) => {
                                const isActive = brandingForm.logoText === sym
                                return (
                                  <button
                                    key={sym}
                                    type="button"
                                    onClick={() => setBrandingForm({ ...brandingForm, logoText: sym })}
                                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition shadow-xs cursor-pointer ${
                                      isActive
                                        ? 'border-[#8C6834] bg-[#141210] text-[#E5C18A] shadow-sm scale-105'
                                        : 'border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] text-[#5C4D3C] hover:border-[#8C6834] hover:bg-[#EFE8DC]'
                                    }`}
                                  >
                                    {sym}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Logo Image Upload & URL */}
                      {(brandingForm.logoType === 'image' || brandingForm.logoType === 'both') && (
                        <div className="space-y-3 rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] p-4">
                          <label className="block text-xs font-bold text-[#141210]">
                            Graphic Brandmark Image
                          </label>

                          {/* File Upload Button + Preview */}
                          <div className="flex items-center gap-3">
                            {brandingForm.logoImageUrl ? (
                              <div className="relative h-14 w-14 shrink-0 rounded-full overflow-hidden border border-[#B68D52]/50 bg-[#F5F0E8] shadow-xs">
                                <img
                                  src={brandingForm.logoImageUrl}
                                  alt="Logo Preview"
                                  className="h-full w-full rounded-full object-cover object-center scale-[1.16]"
                                />
                              </div>
                            ) : null}

                            <div className="flex-1 space-y-1">
                              <input
                                type="file"
                                ref={logoFileInputRef}
                                onChange={handleLogoUpload}
                                accept="image/*"
                                className="hidden"
                              />
                              <button
                                type="button"
                                disabled={isUploadingLogo}
                                onClick={() => logoFileInputRef.current?.click()}
                                className="btn-gold text-xs py-2 px-4 shadow-xs cursor-pointer"
                              >
                                <Upload className="h-3.5 w-3.5" />
                                <span>{isUploadingLogo ? 'Uploading Logo...' : 'Upload Brand Logo'}</span>
                              </button>
                              <p className="text-[10px] text-[#5C4D3C]">
                                PNG, SVG, JPG, WebP transparent or circular medallion formats supported.
                              </p>
                            </div>
                          </div>

                          {/* Direct Logo Image URL Input */}
                          <div>
                            <span className="text-[11px] font-bold text-[#5C4D3C] block mb-1">
                              Or enter direct image URL:
                            </span>
                            <input
                              type="url"
                              value={brandingForm.logoImageUrl}
                              onChange={(e) => setBrandingForm({ ...brandingForm, logoImageUrl: e.target.value })}
                              placeholder="https://example.com/brand-logo.png"
                              className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs text-[#141210] outline-none focus:border-[#8C6834]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 3: ANNOUNCEMENT RIBBON */}
                  {brandingSubTab === 'announcement' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.2)] pb-3">
                        <div className="flex items-center gap-2">
                          <Tag className="h-4 w-4 text-[#7A5B32]" />
                          <h4 className="font-tagline text-sm font-bold uppercase tracking-wider text-[#141210]">
                            Top Announcement Ribbon
                          </h4>
                        </div>
                        <span className="rounded-full bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5B32]">
                          Tab 3 of 4
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5">
                            Announcement Bar Message
                          </label>
                          <textarea
                            rows={3}
                            value={brandingForm.announcementText}
                            onChange={(e) => setBrandingForm({ ...brandingForm, announcementText: e.target.value })}
                            placeholder="e.g. Handcrafted Artisan Drops &amp; Exotic Aquatics Live • Code ATELIER10 for 10% off"
                            className="w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] p-3.5 text-xs text-[#141210] outline-none focus:border-[#8C6834] focus:ring-2 focus:ring-[#D4AF78]/25 shadow-xs leading-relaxed"
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Pinned at the very top of all storefront pages to announce sales, free shipping, or special drops.
                          </p>
                        </div>

                        {/* Curated Presets */}
                        <div className="space-y-2 pt-2 border-t border-[rgba(122,91,50,0.2)]">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#7A5B32]">
                            Curated Announcement Presets (Click to apply):
                          </label>
                          <div className="space-y-1.5">
                            {[
                              'Handcrafted Artisan Drops & Exotic Aquatics Live • Code ATELIER10 for 10% off',
                              '✦ Free Express Shipping on Orders Above ₹1,499 Across India',
                              'Live Transit Arrival Guarantee & Oxygenated Packaging on All Marine Drops',
                              '✨ New Spring Resin & Living Coral Collections Just Dropped',
                              'VIP Studio Access: DM on WhatsApp for Custom Commission Orders',
                            ].map((txt, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setBrandingForm({ ...brandingForm, announcementText: txt })}
                                className="w-full text-left rounded-xl border border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-2.5 text-xs text-[#5C4D3C] hover:bg-[#EFE8DC] hover:border-[#B68D52] hover:text-[#141210] transition shadow-xs flex items-center justify-between group cursor-pointer"
                              >
                                <span className="truncate pr-2 font-medium">{txt}</span>
                                <span className="text-[10px] font-bold text-[#7A5B32] opacity-0 group-hover:opacity-100 transition shrink-0">
                                  Apply ↗
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 4: SUPPORT CHANNELS & WHATSAPP */}
                  {brandingSubTab === 'contact' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.2)] pb-3">
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-[#7A5B32]" />
                          <h4 className="font-tagline text-sm font-bold uppercase tracking-wider text-[#141210]">
                            Support Channels &amp; 1-Click WhatsApp
                          </h4>
                        </div>
                        <span className="rounded-full bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5B32]">
                          Tab 4 of 4
                        </span>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5 flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-[#7A5B32]" />
                            <span>Official Customer Support Email</span>
                          </label>
                          <input
                            type="email"
                            value={brandingForm.contactEmail}
                            onChange={(e) => setBrandingForm({ ...brandingForm, contactEmail: e.target.value })}
                            placeholder="npatelierindia@gmail.com"
                            className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs font-medium text-[#141210] outline-none focus:border-[#8C6834]"
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Displayed in the storefront footer, customer invoices, and contact modals.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#141210] mb-1.5 flex items-center gap-1.5">
                            <MessageCircle className="h-3.5 w-3.5 text-emerald-700" />
                            <span>WhatsApp &amp; Phone Support Line</span>
                          </label>
                          <input
                            type="text"
                            value={brandingForm.contactPhone}
                            onChange={(e) => setBrandingForm({ ...brandingForm, contactPhone: e.target.value })}
                            placeholder="+91 93412 97124"
                            className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs font-bold text-[#141210] outline-none focus:border-[#8C6834]"
                          />
                          <p className="mt-1 text-[11px] text-[#5C4D3C]">
                            Powers the instant &quot;Order on WhatsApp&quot; button across all catalog cards.
                          </p>
                        </div>

                        {/* WhatsApp Ordering Direct Simulation Note */}
                        <div className="rounded-2xl border border-emerald-600/30 bg-emerald-50 p-3.5 space-y-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                            <MessageCircle className="h-4 w-4 text-emerald-700 shrink-0" />
                            <span>Instant WhatsApp Catalog Order Routing</span>
                          </div>
                          <p className="text-[11px] text-emerald-800 leading-relaxed">
                            When customers click &quot;Order on WhatsApp&quot; on any craft or marine item, a pre-filled WhatsApp message will automatically open addressed to <span className="font-bold underline">{brandingForm.contactPhone || '+91 93412 97124'}</span> with the item title, SKU, and price.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 5: GOOGLE REVIEWS AUTO-SYNC */}
                  {brandingSubTab === 'reviews' && (
                    <AdminGoogleReviewsPanel
                      initialConfig={brandingForm.googleReviews}
                      onSynced={(nextReviews) => {
                        setBrandingForm((prev) => ({ ...prev, googleReviews: nextReviews }))
                        updateBranding({ googleReviews: nextReviews }, { skipServerSave: true, silent: true })
                      }}
                      onNotify={showToast}
                    />
                  )}

                  {/* Sub-tab Progressive Navigation Buttons */}
                  <div className="flex items-center justify-between pt-4 border-t border-[rgba(122,91,50,0.2)]">
                    <button
                      type="button"
                      disabled={brandingSubTab === 'identity'}
                      onClick={() => {
                        const tabs: Array<'identity' | 'logo' | 'announcement' | 'contact' | 'reviews'> = [
                          'identity',
                          'logo',
                          'announcement',
                          'contact',
                          'reviews',
                        ]
                        const idx = tabs.indexOf(brandingSubTab)
                        if (idx > 0) setBrandingSubTab(tabs[idx - 1])
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[rgba(122,91,50,0.22)] text-xs font-bold text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Previous Tab</span>
                    </button>

                    <button
                      type="button"
                      disabled={brandingSubTab === 'reviews'}
                      onClick={() => {
                        const tabs: Array<'identity' | 'logo' | 'announcement' | 'contact' | 'reviews'> = [
                          'identity',
                          'logo',
                          'announcement',
                          'contact',
                          'reviews',
                        ]
                        const idx = tabs.indexOf(brandingSubTab)
                        if (idx < tabs.length - 1) setBrandingSubTab(tabs[idx + 1])
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[rgba(122,91,50,0.22)] text-xs font-bold text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210] disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
                    >
                      <span>Next Tab</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Primary Submit & Reset Actions */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-[rgba(122,91,50,0.22)]">
                    <button
                      type="submit"
                      disabled={isSavingBranding}
                      className="btn-gold flex-1 py-3 text-xs font-bold justify-center shadow-[0_6px_20px_rgba(182,141,82,0.28)] cursor-pointer"
                    >
                      <Save className="h-4 w-4" />
                      <span>{isSavingBranding ? 'Saving Changes...' : 'Save Branding Settings'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetBranding}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] px-4 py-2.5 text-xs font-bold text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210] transition cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Reset to Defaults</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Live Device Preview Switcher (Desktop & Mobile) */}
              <div className="space-y-4 lg:sticky lg:top-24">
                {/* Device Switcher Header Card */}
                <div className="flex items-center justify-between rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-2.5 shadow-xs">
                  <div className="flex items-center gap-2 pl-2">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span className="text-xs font-bold text-[#141210]">Live Preview</span>
                  </div>

                  {/* Desktop vs Mobile Toggle Buttons */}
                  <div className="flex items-center gap-1 rounded-xl bg-[#EFE8DC] p-1 border border-[rgba(122,91,50,0.2)]">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        previewDevice === 'desktop'
                          ? 'bg-[#141210] text-[#E5C18A] shadow-xs'
                          : 'text-[#5C4D3C] hover:text-[#141210]'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      <span>Desktop</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        previewDevice === 'mobile'
                          ? 'bg-[#141210] text-[#E5C18A] shadow-xs'
                          : 'text-[#5C4D3C] hover:text-[#141210]'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>Mobile</span>
                    </button>
                  </div>
                </div>

                {/* ========================================================= */}
                {/* VIEW 1: DESKTOP SIMULATOR */}
                {/* ========================================================= */}
                {previewDevice === 'desktop' && (
                  <div className="rounded-2xl overflow-hidden border border-[rgba(122,91,50,0.25)] bg-[#F5F0E8] shadow-lg space-y-0">
                    {/* Desktop Browser Chrome */}
                    <div className="bg-[#EFE8DC] px-3.5 py-2.5 border-b border-[rgba(122,91,50,0.2)] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-400 inline-block" />
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400 inline-block" />
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />
                        <div className="ml-2 flex items-center gap-1.5 rounded-lg bg-[#FCF9F4] border border-[rgba(122,91,50,0.22)] px-2.5 py-0.5 text-[10px] text-[#5C4D3C] font-mono">
                          <span className="text-[#7A5B32]">🔒</span>
                          <span>https://npatelier.in</span>
                        </div>
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#7A5B32]">
                        Desktop View
                      </span>
                    </div>

                    {/* Viewport Content */}
                    <div className="p-3 sm:p-4 bg-[#F5F0E8] space-y-3.5">
                      {/* 1. Desktop Simulated Top Ribbon */}
                      <div className="rounded-xl bg-[#141210] border border-[#B68D52]/50 p-2 text-center text-[10px] font-bold text-[#E5C18A] flex items-center justify-center gap-1.5 shadow-xs">
                        <Sparkles className="h-3 w-3 text-[#D4AF78] shrink-0" />
                        <span className="truncate">
                          {brandingForm.announcementText || 'Handcrafted Artisan Drops & Exotic Aquatics Live'}
                        </span>
                      </div>

                      {/* 2. Desktop Navigation Header */}
                      <div className="rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-3 sm:p-3.5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          {/* Brand Logo & Title */}
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {brandingForm.logoImageUrl &&
                            (brandingForm.logoType === 'image' || brandingForm.logoType === 'both') ? (
                              <div className="h-8 w-8 rounded-full overflow-hidden border border-[#B68D52]/50 bg-[#F5F0E8] shadow-xs shrink-0">
                                <img
                                  src={brandingForm.logoImageUrl}
                                  alt="Logo"
                                  className="h-full w-full rounded-full object-cover object-center scale-[1.16]"
                                />
                              </div>
                            ) : null}

                            {(!brandingForm.logoImageUrl ||
                              brandingForm.logoType === 'icon' ||
                              brandingForm.logoType === 'both') && (
                              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#FCF9F4] text-[#141210] border border-[#B68D52]/60 font-tagline font-bold text-xs shadow-xs shrink-0">
                                {brandingForm.logoText === 'NP' || !brandingForm.logoText ? <NpMonogramSvg className="h-4 w-auto text-[#141210]" /> : brandingForm.logoText}
                              </span>
                            )}

                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#141210] leading-tight truncate">
                                <BrandTitle siteName={brandingForm.siteName || 'NP Atelier'} />
                              </p>
                              <p className="font-tagline italic text-[10px] font-medium text-[#7A5B32] truncate">
                                {brandingForm.tagline || 'Where elegance is handcrafted'}
                              </p>
                            </div>
                          </div>

                          {/* Desktop Header Badges */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="rounded-full bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] text-[#7A5B32] px-2 py-0.5 text-[9px] font-bold hidden sm:inline">
                              Wishlist (3)
                            </span>
                            <span className="rounded-full bg-[#141210] text-[#E5C18A] border border-[#B68D52]/60 px-2.5 py-1 text-[10px] font-extrabold shadow-xs">
                              Bag (2)
                            </span>
                          </div>
                        </div>

                        {/* Desktop Nav Links */}
                        <div className="flex items-center gap-3 pt-2 border-t border-[rgba(122,91,50,0.16)] text-[10px] font-bold text-[#5C4D3C]">
                          <span className="text-[#141210] border-b-2 border-[#B68D52] pb-0.5">Artisan Drops</span>
                          <span>Living Aquatics</span>
                          <span>Meet Makers</span>
                          <span>Inspiration</span>
                        </div>
                      </div>

                      {/* 3. Hero Stage Banner */}
                      <div className="rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] p-3.5 shadow-xs">
                        <span className="inline-block rounded-full bg-[#EFE8DC] border border-[#B68D52]/40 px-2 py-0.5 text-[9px] font-bold text-[#7A5B32] mb-1 shadow-2xs">
                          ✦ Spring Curation
                        </span>
                        <h5 className="font-tagline text-base font-bold text-[#141210] leading-snug">
                          Where Fine Art Meets Living Waters.
                        </h5>
                        <p className="text-[10px] text-[#5C4D3C] mt-1 leading-relaxed">
                          Curated by <span className="font-bold text-[#141210]">{brandingForm.siteName || 'NP Atelier'}</span> Studio.
                        </p>
                      </div>

                      {/* 4. Desktop Luxury Footer Card */}
                      <div className="rounded-2xl bg-gradient-to-b from-[#F2ECE2] to-[#EAE0D1] text-[#141210] p-4 border border-[rgba(122,91,50,0.25)] space-y-2.5 shadow-sm">
                        <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.18)] pb-2">
                          <div>
                            <p className="text-sm font-bold text-[#141210] truncate">
                              <BrandTitle siteName={brandingForm.siteName || 'NP Atelier'} />
                            </p>
                            <p className="font-tagline italic text-[10px] text-[#7A5B32] truncate">
                              {brandingForm.tagline || 'Where elegance is handcrafted'}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#FCF9F4] border border-[#B68D52]/40 px-2 py-0.5 text-[8px] font-mono font-bold text-[#7A5B32]">
                            FOOTER
                          </span>
                        </div>

                        {/* Contact Badges in Footer */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
                          <div className="flex items-center gap-1.5 rounded-xl bg-[#FCF9F4] border border-[rgba(122,91,50,0.2)] p-2 truncate">
                            <Mail className="h-3 w-3 text-[#7A5B32] shrink-0" />
                            <span className="text-[#141210] font-medium truncate">
                              {brandingForm.contactEmail || 'npatelierindia@gmail.com'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-600/30 p-2 truncate">
                            <MessageCircle className="h-3 w-3 text-emerald-700 shrink-0" />
                            <span className="text-emerald-800 font-bold truncate">
                              {brandingForm.contactPhone || '+91 93412 97124'}
                            </span>
                          </div>
                        </div>

                        {/* Copyright note */}
                        <p className="text-[9px] text-[#5C4D3C] pt-1 border-t border-[rgba(122,91,50,0.16)] flex items-center justify-between">
                          <span>© 2026 {brandingForm.siteName || 'NP Atelier'}. All rights reserved.</span>
                          <span className="text-[#7A5B32] font-bold">100% Artisan Value</span>
                        </p>
                      </div>

                      {/* 5. Customer Invoice Preview */}
                      <div className="rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-3.5 shadow-xs space-y-2">
                        <div className="flex items-center justify-between border-b border-[rgba(122,91,50,0.16)] pb-1.5 text-[10px] font-bold">
                          <span className="flex items-center gap-1 text-[#7A5B32]">
                            <Receipt className="h-3 w-3" />
                            <span>Customer Invoice Preview</span>
                          </span>
                          <span className="text-[#5C4D3C] font-mono">#INV-9842</span>
                        </div>

                        <div className="flex items-center justify-between text-xs font-bold text-[#141210]">
                          <span className="truncate max-w-[170px]">{brandingForm.siteName} Special Drop</span>
                          <span className="text-[#7A5B32] font-mono">{brandingForm.currency || '₹'}1,599</span>
                        </div>

                        <p className="text-[10px] text-[#5C4D3C] flex items-center justify-between">
                          <span>Invoice dispatched to buyer</span>
                          <span className="font-bold text-emerald-700">Verified Dispatch ✓</span>
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================= */}
                {/* VIEW 2: SMARTPHONE MOBILE SIMULATOR */}
                {/* ========================================================= */}
                {previewDevice === 'mobile' && (
                  <div className="max-w-[340px] mx-auto rounded-[38px] border-[5px] border-[#2A2318] p-2.5 bg-[#14120E] shadow-2xl relative transition-all duration-300">
                    {/* Dynamic Island Pill */}
                    <div className="w-20 h-4 bg-black rounded-full mx-auto mb-2 flex items-center justify-center">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-900/60 ml-auto mr-2" />
                    </div>

                    {/* Mobile Viewport Screen */}
                    <div className="rounded-[28px] overflow-hidden bg-[#F5F0E8] border border-[rgba(122,91,50,0.24)] space-y-3 p-3">
                      {/* Mobile Top Announcement Ribbon */}
                      <div className="rounded-lg bg-[#141210] p-1.5 text-center text-[9px] font-bold text-[#E5C18A] flex items-center justify-center gap-1 truncate shadow-2xs">
                        <Sparkles className="h-2.5 w-2.5 text-[#D4AF78] shrink-0" />
                        <span className="truncate">
                          {brandingForm.announcementText || 'Handcrafted Artisan Drops Live'}
                        </span>
                      </div>

                      {/* Mobile Header Bar */}
                      <div className="rounded-xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-2.5 shadow-2xs flex items-center justify-between gap-2">
                        {/* Hamburger icon representation */}
                        <div className="grid h-7 w-7 place-items-center rounded-lg bg-[#EFE8DC] border border-[rgba(122,91,50,0.22)] text-[#7A5B32] shrink-0">
                          <span className="text-xs font-bold">☰</span>
                        </div>

                        {/* Center Logo & Brand Name */}
                        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
                          {brandingForm.logoImageUrl &&
                          (brandingForm.logoType === 'image' || brandingForm.logoType === 'both') ? (
                            <div className="h-6 w-6 rounded-full overflow-hidden border border-[#B68D52]/50 bg-[#F5F0E8] shrink-0">
                              <img
                                src={brandingForm.logoImageUrl}
                                alt="Logo"
                                className="h-full w-full rounded-full object-cover object-center scale-[1.16]"
                              />
                            </div>
                          ) : null}

                          {(!brandingForm.logoImageUrl ||
                            brandingForm.logoType === 'icon' ||
                            brandingForm.logoType === 'both') && (
                            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#FCF9F4] text-[#141210] border border-[#B68D52]/60 font-tagline font-bold text-[10px] shrink-0">
                              {brandingForm.logoText === 'NP' || !brandingForm.logoText ? <NpMonogramSvg className="h-3 w-auto text-[#141210]" /> : brandingForm.logoText}
                            </span>
                          )}

                          <div className="min-w-0 text-center">
                            <p className="text-xs font-bold text-[#141210] leading-tight truncate">
                              <BrandTitle siteName={brandingForm.siteName || 'NP Atelier'} />
                            </p>
                          </div>
                        </div>

                        {/* Shopping Bag */}
                        <div className="grid h-7 w-7 place-items-center rounded-lg bg-[#141210] text-[#E5C18A] border border-[#B68D52]/60 text-[10px] font-bold shrink-0">
                          2
                        </div>
                      </div>

                      {/* Mobile Hero Spotlight */}
                      <div className="rounded-xl border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] p-3 text-center space-y-1 shadow-2xs">
                        <span className="inline-block rounded-full bg-[#EFE8DC] border border-[#B68D52]/40 px-2 py-0.5 text-[8px] font-bold text-[#7A5B32]">
                          ✦ Fine Art &amp; Living Waters
                        </span>
                        <h6 className="text-xs font-bold text-[#141210]">
                          <BrandTitle siteName={brandingForm.siteName || 'NP Atelier'} />
                        </h6>
                        <p className="font-tagline italic text-[10px] text-[#7A5B32] leading-snug">
                          {brandingForm.tagline || 'Where elegance is handcrafted'}
                        </p>
                      </div>

                      {/* Mobile Product Card with 1-Click WhatsApp */}
                      <div className="rounded-xl border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] p-2.5 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className="truncate max-w-[130px] text-[#141210]">Aura Ocean Resin Board</span>
                          <span className="text-[#7A5B32] font-mono">{brandingForm.currency || '₹'}1,850</span>
                        </div>

                        {/* Simulated Mobile Order on WhatsApp Button */}
                        <div className="rounded-lg bg-emerald-600 text-white p-2 text-center text-[10px] font-bold flex items-center justify-center gap-1.5 shadow-xs">
                          <MessageCircle className="h-3 w-3 text-white shrink-0" />
                          <span className="truncate">Order on WhatsApp</span>
                        </div>
                      </div>

                      {/* Mobile Simulated Bottom Dock */}
                      <div className="rounded-xl bg-[#FCF9F4]/95 text-[#5C4D3C] p-2 border border-[rgba(122,91,50,0.24)] flex items-center justify-around text-[8px] font-bold shadow-xs">
                        <span className="text-[#7A5B32] flex flex-col items-center">
                          <span>✦</span>
                          <span>Home</span>
                        </span>
                        <span className="flex flex-col items-center opacity-75">
                          <span>🎨</span>
                          <span>Crafts</span>
                        </span>
                        <span className="flex flex-col items-center opacity-75">
                          <span>🐠</span>
                          <span>Aquatics</span>
                        </span>
                        <span className="flex flex-col items-center opacity-75">
                          <span>♡</span>
                          <span>Saved</span>
                        </span>
                        <span className="flex flex-col items-center opacity-75">
                          <span>👜</span>
                          <span>Bag</span>
                        </span>
                      </div>
                    </div>

                    {/* Smartphone Home Bar Indicator */}
                    <div className="w-28 h-1 bg-white/40 rounded-full mx-auto mt-2" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: ADMIN-CONTROLLED REGIONAL DELIVERY CHARGES */}
        {/* ========================================================================= */}
        {activeTab === 'delivery' && (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
            {/* Header & Actions */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="section-eyebrow">
                    <Truck className="h-3.5 w-3.5 text-[#7A5B32]" />
                    Pan-India Logistics &amp; Shipping Charges
                  </span>
                  <span className="rounded-full bg-emerald-50 border border-emerald-600/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    Database Synced
                  </span>
                </div>
                <h2 className="mt-1 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                  Regional Delivery <span className="italic font-normal text-gold-gradient font-tagline">Management</span>
                </h2>
                <p className="body-lead mt-1 text-xs sm:text-sm text-[#5C4D3C] max-w-2xl">
                  Configure official delivery charges in ₹, toggle zone enablement, and set transit timelines for North, South, East, and West India.
                  All delivery charges are stored in the database and securely verified on the backend during checkout.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={handleResetDeliveryCharges}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FAF6EF] px-4 py-2 text-xs font-bold text-[#5C4D3C] hover:text-[#141210] hover:bg-[#EFE8DC] transition shadow-xs cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reset Defaults</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveDeliveryCharges()}
                  disabled={isSavingDelivery}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D4AF78] hover:bg-[#E5C18A] px-5 py-2.5 text-xs font-bold text-[#141210] border border-[#B68D52] shadow-[0_8px_20px_rgba(182,141,82,0.28)] transition active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{isSavingDelivery ? 'Saving...' : 'Save All Delivery Charges'}</span>
                </button>
              </div>
            </div>

            {/* Open Horizontal Delivery Metrics Strip */}
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 border-t border-b border-[rgba(122,91,50,0.2)] py-5">
              <div className="lg:pr-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5C4D3C]">Active Coverage</span>
                  <Globe className="h-4 w-4 text-[#7A5B32]" />
                </div>
                <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#141210]">
                  {Object.values(deliveryForm.regions || {}).filter((r) => r.enabled).length} / 4 Zones
                </p>
                <p className="mt-1 text-[11px] text-[#5C4D3C]">Covering all 28 states &amp; 8 UTs</p>
              </div>

              <div className="lg:px-4 lg:border-l lg:border-[rgba(122,91,50,0.18)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5C4D3C]">North Zone Rate</span>
                  <Compass className="h-4 w-4 text-[#7A5B32]" />
                </div>
                <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#7A5B32]">
                  ₹{deliveryForm.regions.north?.fee || 0}
                </p>
                <p className="mt-1 text-[11px] text-[#5C4D3C]">
                  {deliveryForm.regions.north?.enabled ? `Active • ${deliveryForm.regions.north?.estimatedDays}` : 'Suspended'}
                </p>
              </div>

              <div className="lg:px-4 lg:border-l lg:border-[rgba(122,91,50,0.18)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5C4D3C]">South Zone Rate</span>
                  <Truck className="h-4 w-4 text-[#7A5B32]" />
                </div>
                <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#7A5B32]">
                  ₹{deliveryForm.regions.south?.fee || 0}
                </p>
                <p className="mt-1 text-[11px] text-[#5C4D3C]">
                  {deliveryForm.regions.south?.enabled ? `Active • ${deliveryForm.regions.south?.estimatedDays}` : 'Suspended'}
                </p>
              </div>

              <div className="lg:pl-4 lg:border-l lg:border-[rgba(122,91,50,0.18)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#5C4D3C]">East &amp; West Rates</span>
                  <ShieldCheck className="h-4 w-4 text-[#7A5B32]" />
                </div>
                <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[#141210]">
                  ₹{deliveryForm.regions.east?.fee || 0} <span className="text-xs text-[#5C4D3C]">/</span> ₹{deliveryForm.regions.west?.fee || 0}
                </p>
                <p className="mt-1 text-[11px] text-[#5C4D3C]">Backend price verification</p>
              </div>
            </div>

            {/* 4 OPEN REGIONAL SECTIONS: NORTH, SOUTH, EAST, WEST */}
            <div className="grid gap-8 grid-cols-1 md:grid-cols-2">
              {(['north', 'south', 'east', 'west'] as RegionKey[]).map((regKey) => {
                const reg = deliveryForm.regions[regKey]
                if (!reg) return null
                const isEnabled = reg.enabled

                return (
                  <div
                    key={regKey}
                    className={`border-t border-[rgba(122,91,50,0.22)] pt-5 flex flex-col justify-between transition-opacity duration-300 ${
                      isEnabled ? 'opacity-100' : 'opacity-65'
                    }`}
                  >
                    <div>
                      {/* Top Bar: Title & Toggle */}
                      <div className="flex items-center justify-between gap-3 border-b border-[rgba(122,91,50,0.18)] pb-4">
                        <div className="flex items-center gap-3">
                          <div className={`grid h-10 w-10 sm:h-11 sm:w-11 place-items-center rounded-xl border text-sm font-bold ${
                            isEnabled
                              ? 'bg-[#EFE8DC] border-[#B68D52]/50 text-[#7A5B32] shadow-xs'
                              : 'bg-[#E5DEC9] border-[rgba(122,91,50,0.25)] text-[#5C4D3C]'
                          }`}>
                            <span className="font-tagline font-black">{regKey[0].toUpperCase()}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-tagline text-lg sm:text-xl font-bold text-[#141210]">
                                {reg.name} Region
                              </h3>
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider border ${
                                isEnabled
                                  ? 'bg-emerald-50 border-emerald-600/30 text-emerald-800'
                                  : 'bg-rose-50 border-rose-600/30 text-rose-700'
                              }`}>
                                {isEnabled ? 'Active ✓' : 'Disabled ✕'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5C4D3C]">
                              {isEnabled ? 'Customers in this zone can place orders' : 'Delivery temporarily suspended'}
                            </p>
                          </div>
                        </div>

                        {/* Enable / Disable Switch */}
                        <button
                          type="button"
                          onClick={() => handleRegionToggle(regKey)}
                          className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            isEnabled ? 'bg-[#D4AF78]' : 'bg-[#D6CCB9]'
                          }`}
                          role="switch"
                          aria-checked={isEnabled}
                          title={isEnabled ? 'Click to Disable Region' : 'Click to Enable Region'}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#141210] shadow-md ring-0 transition duration-200 ease-in-out ${
                              isEnabled ? 'translate-x-6' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Fields: Fee in ₹ & Estimated Days */}
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {/* Delivery Fee Input in ₹ */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-[#141210] flex items-center justify-between">
                            <span>Delivery Fee (₹)</span>
                            <span className="text-[10px] text-[#7A5B32] font-normal">Customer Charge</span>
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-[#7A5B32] text-base">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              disabled={!isEnabled}
                              value={reg.fee}
                              onChange={(e) => handleRegionFeeChange(regKey, e.target.value)}
                              placeholder="49"
                              className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] pl-8 pr-3.5 text-base font-bold text-[#141210] outline-none transition focus:border-[#8C6834] focus:ring-1 focus:ring-[#D4AF78]/40 disabled:opacity-50"
                            />
                          </div>
                        </div>

                        {/* Estimated Days */}
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-[#141210] flex items-center justify-between">
                            <span>Estimated Transit</span>
                            <span className="text-[10px] text-[#5C4D3C] font-normal">SLA Display</span>
                          </label>
                          <input
                            type="text"
                            disabled={!isEnabled}
                            value={reg.estimatedDays}
                            onChange={(e) => handleRegionDaysChange(regKey, e.target.value)}
                            placeholder="2-4 Business Days"
                            className="h-11 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs font-bold text-[#141210] outline-none transition focus:border-[#8C6834] focus:ring-1 focus:ring-[#D4AF78]/40 disabled:opacity-50"
                          />
                        </div>
                      </div>

                      {/* Covered States & Geographical Area */}
                      <div className="mt-4 pt-4 border-t border-[rgba(122,91,50,0.16)]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C4D3C] mb-2 flex items-center gap-1.5">
                          <MapPin className="h-3 w-3 text-[#7A5B32]" /> Covered States &amp; Territories ({reg.states?.length || 0})
                        </p>
                        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                          {reg.states?.map((st) => (
                            <span
                              key={st}
                              className="inline-block rounded-md border border-[rgba(122,91,50,0.2)] bg-[#EFE8DC]/75 px-2 py-0.5 text-[10px] font-medium text-[#141210]"
                            >
                              {st}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[rgba(122,91,50,0.16)] flex items-center justify-between text-[11px] text-[#5C4D3C]">
                      <span>Checkout Status:</span>
                      <span className="font-bold text-[#7A5B32]">
                        {isEnabled ? `Adds ₹${reg.fee} to Order` : 'Zone Suspended'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* LIVE CUSTOMER CHECKOUT TOTAL CALCULATOR SIMULATOR (Unboxed Hairline) */}
            <div className="border-t border-b border-[rgba(122,91,50,0.22)] py-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[rgba(122,91,50,0.18)] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#7A5B32]">✦ Live Checkout Preview</span>
                    <span className="rounded-full bg-[#EFE8DC] border border-[#B68D52]/35 px-2 py-0.5 text-[9px] font-bold text-[#7A5B32]">
                      Interactive Test
                    </span>
                  </div>
                  <h3 className="font-tagline text-lg sm:text-xl font-bold text-[#141210] mt-0.5">
                    Dynamic Customer Checkout Recalculation Preview
                  </h3>
                </div>
                <div className="text-xs text-[#5C4D3C]">
                  Click each zone to see real-time customer total calculation:
                </div>
              </div>

              {/* Zone Selector Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(['north', 'south', 'east', 'west'] as RegionKey[]).map((regKey) => {
                  const reg = deliveryForm.regions[regKey]
                  const isSimActive = simulatedRegion === regKey
                  const isEnabled = reg?.enabled

                  return (
                    <button
                      key={regKey}
                      type="button"
                      onClick={() => setSimulatedRegion(regKey)}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSimActive
                          ? 'border-[#B68D52] bg-[#EFE8DC] shadow-sm'
                          : 'border-[rgba(122,91,50,0.2)] bg-[#FCF9F4] hover:border-[#B68D52]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-[#141210]">{reg?.name}</span>
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded ${
                          isEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                        }`}>
                          {isEnabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-extrabold text-[#7A5B32]">
                        ₹{reg?.fee || 0}
                      </p>
                    </button>
                  )
                })}
              </div>

              {/* Simulated Calculation Breakdown */}
              {(() => {
                const simReg = deliveryForm.regions[simulatedRegion]
                const simFee = simReg?.enabled ? Number(simReg.fee) || 0 : 0
                const exampleSubtotal = 1499
                const exampleDiscount = 150
                const simTotal = exampleSubtotal - exampleDiscount + simFee

                return (
                  <div className="rounded-xl border border-[rgba(122,91,50,0.2)] bg-[#F5F0E8] p-4 text-xs space-y-2">
                    <div className="flex justify-between text-[#5C4D3C]">
                      <span>Order Subtotal (2 items)</span>
                      <span className="font-bold text-[#141210]">₹{exampleSubtotal}</span>
                    </div>
                    <div className="flex justify-between text-[#7A5B32] font-semibold">
                      <span>Promotional Coupon (ATELIER10)</span>
                      <span>-₹{exampleDiscount}</span>
                    </div>
                    <div className="flex justify-between items-center text-[#5C4D3C] pt-1 border-t border-[rgba(122,91,50,0.14)]">
                      <span className="flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-[#7A5B32]" />
                        <span>Regional Delivery ({simReg?.name} Zone)</span>
                      </span>
                      <span className="font-bold text-[#7A5B32]">
                        {simReg?.enabled ? `+₹${simFee}` : 'Zone Disabled (Cannot Checkout)'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-bold text-[#141210] pt-2 border-t border-[rgba(122,91,50,0.2)]">
                      <span>Total Customer Due</span>
                      <span className="text-lg font-extrabold text-[#7A5B32]">
                        {simReg?.enabled ? `₹${simTotal}` : 'N/A (Disabled)'}
                      </span>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Bottom Save Action Bar */}
            <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B68D52]/40 bg-[#FCF9F4] px-5 py-4 shadow-[0_10px_35px_rgba(20,18,16,0.12)]">
              <div className="flex items-center gap-2 text-xs text-[#141210]">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <span className="font-bold">Database Delivery Rate Controller</span>
                <span className="hidden sm:inline text-[#5C4D3C]">• All rates save live to MongoDB and Local Fallback</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveDeliveryCharges()}
                  disabled={isSavingDelivery}
                  className="inline-flex items-center gap-2 rounded-full bg-[#D4AF78] hover:bg-[#E5C18A] px-6 py-2.5 text-xs font-bold text-[#141210] border border-[#B68D52] shadow-md transition active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  <span>{isSavingDelivery ? 'Saving...' : 'Save All Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: ORDERS & FULFILLMENT */}
        {/* ========================================================================= */}
        {activeTab === 'orders' && (() => {
          const activeWorldOrders = adminWorld === 'aquarium' ? metrics.aquaticOrders : metrics.craftOrders
          return (
          <div className="space-y-4 sm:space-y-6">
            <div className="border-t border-b border-[rgba(122,91,50,0.2)]">
              <div className="border-b border-[rgba(122,91,50,0.18)] py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-tagline text-lg sm:text-xl font-bold text-[#141210]">
                    {adminWorld === 'aquarium' ? 'Aquatic Orders' : 'Craft Orders'} ({activeWorldOrders.length})
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#5C4D3C]">
                    {adminWorld === 'aquarium'
                      ? 'Manage oxygenated aquatic bagging, live transit & aquarium shipments'
                      : 'Manage handmade craft packing, custom pieces & courier tracking'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (refreshOrders) {
                      await refreshOrders()
                      showToast({
                        title: 'Orders Synchronized',
                        message: 'Latest customer orders loaded from database.',
                        type: 'info',
                      })
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FCF9F4] px-3.5 py-1.5 text-xs font-bold text-[#7A5B32] hover:bg-[#EFE8DC] transition shadow-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh Orders</span>
                </button>
              </div>

              {/* Mobile View: Dedicated Luxury Order Cards (md:hidden) */}
              <div className="block md:hidden divide-y divide-[rgba(122,91,50,0.14)]">
                {activeWorldOrders.length === 0 ? (
                  <div className="p-8 text-center text-[#5C4D3C]">
                    <Package className="mx-auto h-8 w-8 text-[#7A5B32]/60 mb-2" />
                    <p className="font-tagline text-sm font-bold text-[#141210]">
                      No {adminWorld === 'aquarium' ? 'Aquatic' : 'Craft'} Orders Yet
                    </p>
                    <p className="text-[11px] text-[#5C4D3C] mt-1">
                      Live orders placed by buyers on the store will appear here in real time.
                    </p>
                  </div>
                ) : (
                  activeWorldOrders.map((order: any) => {
                    const hasAquatics = order.items?.some(
                      (i: any) => i.department === 'aquarium' || aquariumCategories.includes(i.category)
                    )
                    return (
                      <div key={order.orderId} className="p-3.5 space-y-3 bg-[#FCF9F4] transition hover:bg-[#FAF6EF]">
                        {/* Top: Order ID & Date & View */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-bold text-[#7A5B32] bg-[#EFE8DC] px-2 py-0.5 rounded-lg border border-[rgba(122,91,50,0.22)]">
                              #{order.orderId}
                            </span>
                            {hasAquatics && (
                              <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 text-[8px] font-bold text-cyan-800">
                                🐟 Aquatic
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-[#5C4D3C] font-medium">{order.date}</span>
                        </div>

                        {/* Customer & Items Summary */}
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-[#141210]">{order.customer?.fullName || 'Customer'}</p>
                            <p className="text-[10px] text-[#5C4D3C]">
                              {order.customer?.city || 'India'}{order.customer?.phone ? ` • ${order.customer.phone}` : ''}
                            </p>
                            {order.deliveryRegion && (
                              <p className="text-[10px] text-[#7A5B32] font-bold mt-0.5">
                                🚚 {order.deliveryRegion} Zone (₹{order.deliveryFee ?? order.shipping ?? 0})
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-extrabold text-[#7A5B32]">₹{order.total?.toFixed(0)}</p>
                            <p className="text-[10px] text-[#5C4D3C] font-semibold">{order.items?.length || 1} item(s)</p>
                          </div>
                        </div>

                        {/* Status Select & Action Button */}
                        <div className="flex items-center gap-2 pt-1 border-t border-[rgba(122,91,50,0.14)]">
                          <div className="flex-1 min-w-0">
                            <AtelierSelect
                              value={order.status}
                              onChange={(val) => updateOrderStatus(order.orderId, val)}
                              size="xs"
                              ariaLabel={`Update status for order ${order.orderId}`}
                              className="w-full"
                              options={[
                                { value: 'Pending Confirmation', label: 'Pending Confirmation' },
                                { value: 'Order Confirmed', label: 'Order Confirmed' },
                                { value: 'Aquatic Packing & Oxygenation', label: 'Aquatic Packing' },
                                { value: 'Handcrafting & Packing', label: 'Craft Packing' },
                                { value: 'Shipped (Express Courier)', label: 'Shipped' },
                                { value: 'Delivered', label: 'Delivered' },
                                { value: 'Cancelled', label: 'Cancelled' },
                              ]}
                            />
                          </div>
                          {order.status === 'Pending Confirmation' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.orderId, 'Order Confirmed')}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-xs shrink-0"
                            >
                              ✓ Confirm
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              updateOrderPaymentStatus(
                                order.orderId,
                                order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid'
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition shadow-xs shrink-0 cursor-pointer ${
                              order.paymentStatus === 'Paid'
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                                : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                            }`}
                          >
                            {order.paymentStatus === 'Paid' ? 'Paid ✓' : 'Mark Paid'}
                          </button>
                          {order.status !== 'Pending Confirmation' && order.status !== 'Cancelled' && (
                            <a
                              href={buildCustomerUpiWhatsAppUrl({
                                customerPhone: order.customer?.phone,
                                customerName: order.customer?.fullName,
                                orderId: order.orderId,
                                amount: Number(order.total) || 0,
                                upiId: branding?.upiId || '',
                                payeeName: branding?.upiPayeeName || branding?.siteName || 'NP Atelier',
                              })}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl bg-[#D4AF78] px-2.5 py-1.5 text-[11px] font-bold text-[#141210] hover:bg-[#E5C18A] transition shadow-xs shrink-0"
                              title="Send pre-filled UPI Link on WhatsApp"
                            >
                              UPI Link
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#EFE8DC] px-3 py-1.5 text-xs font-bold text-[#7A5B32] hover:bg-[#D4AF78] hover:text-[#141210] transition shadow-xs shrink-0"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Desktop View: Full 7-Column Data Table (hidden md:block) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] font-bold uppercase tracking-wider text-[#5C4D3C]">
                    <tr>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Items Summary</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Fulfillment Status</th>
                      <th className="p-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(122,91,50,0.14)]">
                    {activeWorldOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-[#5C4D3C]">
                          <Package className="mx-auto h-10 w-10 text-[#7A5B32]/60 mb-2" />
                          <p className="font-tagline text-base font-bold text-[#141210]">
                            No {adminWorld === 'aquarium' ? 'Aquatic' : 'Craft'} Orders Yet
                          </p>
                          <p className="text-xs text-[#5C4D3C] mt-1">
                            Live orders placed by buyers on the store will appear here in real time.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      activeWorldOrders.map((order: any) => {
                        const hasAquatics = order.items?.some(
                          (i: any) => i.department === 'aquarium' || aquariumCategories.includes(i.category)
                        )
                        return (
                          <tr key={order.orderId} className="transition hover:bg-[#FAF6EF]">
                            <td className="p-4 font-mono font-bold text-[#141210]">{order.orderId}</td>
                            <td className="p-4 text-[#5C4D3C]">{order.date}</td>
                            <td className="p-4">
                              <p className="font-bold text-[#141210]">{order.customer?.fullName || 'Customer'}</p>
                              <p className="text-[10px] text-[#5C4D3C]">
                                {order.customer?.city || 'India'}
                                {order.deliveryRegion && (
                                  <span className="ml-1.5 inline-flex items-center rounded-md bg-[#EFE8DC] border border-[rgba(122,91,50,0.24)] px-1.5 py-0.2 text-[9px] font-bold text-[#7A5B32]">
                                    {order.deliveryRegion} • ₹{order.deliveryFee ?? order.shipping ?? 0}
                                  </span>
                                )}
                              </p>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-[#141210]">
                                  {order.items?.length || 1} item(s)
                                </span>
                                {hasAquatics && (
                                  <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 text-[8px] font-bold text-cyan-800">
                                    Aquatic
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-sm font-extrabold text-[#7A5B32]">₹{order.total?.toFixed(0)}</td>
                            <td className="p-4">
                              <AtelierSelect
                                value={order.status}
                                onChange={(val) => updateOrderStatus(order.orderId, val)}
                                size="xs"
                                ariaLabel={`Update status for order ${order.orderId}`}
                                className="min-w-[185px]"
                                options={[
                                  'Pending Confirmation',
                                  'Order Confirmed',
                                  'Aquatic Packing & Oxygenation',
                                  'Handcrafting & Packing',
                                  'Shipped (Express Courier)',
                                  'Delivered',
                                  'Cancelled',
                                ]}
                              />
                            </td>
                            <td className="p-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {order.status === 'Pending Confirmation' && (
                                  <button
                                    type="button"
                                    onClick={() => updateOrderStatus(order.orderId, 'Order Confirmed')}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-emerald-700 shadow-sm cursor-pointer"
                                  >
                                    ✓ Confirm
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateOrderPaymentStatus(
                                      order.orderId,
                                      order.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid'
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold border transition shadow-sm cursor-pointer ${
                                    order.paymentStatus === 'Paid'
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                                      : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                                  }`}
                                >
                                  {order.paymentStatus === 'Paid' ? 'Paid ✓' : 'Mark Paid'}
                                </button>
                                {order.status !== 'Pending Confirmation' && order.status !== 'Cancelled' && (
                                  <a
                                    href={buildCustomerUpiWhatsAppUrl({
                                      customerPhone: order.customer?.phone,
                                      customerName: order.customer?.fullName,
                                      orderId: order.orderId,
                                      amount: Number(order.total) || 0,
                                      upiId: branding?.upiId || '',
                                      payeeName: branding?.upiPayeeName || branding?.siteName || 'NP Atelier',
                                    })}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF78] px-2.5 py-1 text-xs font-bold text-[#141210] transition hover:bg-[#E5C18A] shadow-sm cursor-pointer"
                                    title="Send pre-filled UPI Link on WhatsApp"
                                  >
                                    UPI Link
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(order)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[rgba(122,91,50,0.24)] bg-[#EFE8DC] px-2.5 py-1 text-xs font-bold text-[#141210] transition hover:bg-[#D4AF78] shadow-sm cursor-pointer"
                                >
                                  <Eye className="h-3.5 w-3.5" /> View
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          )
        })()}

        {/* ========================================================================= */}
        {/* TAB 5: PROMOS & COUPONS */}
        {/* ========================================================================= */}
        {activeTab === 'coupons' && (
          <div className="grid gap-8 lg:gap-0 lg:grid-cols-[1fr_1.1fr] lg:divide-x lg:divide-[rgba(122,91,50,0.2)] border-t border-[rgba(122,91,50,0.2)] pt-6">
            {/* Create Coupon Form (Open-Canvas) */}
            <div className="lg:pr-8">
              <h3 className="font-tagline text-lg sm:text-xl font-bold text-[#141210]">Create Promotional Coupon</h3>
              <p className="mt-1 text-xs text-[#5C4D3C]">
                New codes will be immediately valid for customers in the storefront checkout.
              </p>

              <form onSubmit={handleCreateCoupon} className="mt-4 sm:mt-5 space-y-3.5 sm:space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141210]">Coupon Code</label>
                  <input
                    required
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                    placeholder="e.g. AQUASPRING25"
                    className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 font-mono text-xs font-bold uppercase text-[#141210] outline-none focus:border-[#8C6834] shadow-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#141210]">Discount Type</label>
                    <AtelierSelect
                      value={newCoupon.type}
                      onChange={(val) => setNewCoupon({ ...newCoupon, type: val })}
                      size="sm"
                      ariaLabel="Coupon discount type"
                      className="w-full"
                      options={[
                        { value: 'percent', label: 'Percentage (%)' },
                        { value: 'fixed', label: 'Fixed Amount (₹)' },
                        { value: 'shipping', label: 'Free Shipping' },
                      ]}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#141210]">Discount Value</label>
                    <input
                      type="number"
                      value={newCoupon.value}
                      onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                      placeholder="15"
                      className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs font-bold text-[#141210] outline-none shadow-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141210]">Promotion Description / Label</label>
                  <input
                    value={newCoupon.label}
                    onChange={(e) => setNewCoupon({ ...newCoupon, label: e.target.value })}
                    placeholder="e.g. 15% Off Spring Aquatics & Crafts"
                    className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3.5 text-xs text-[#141210] outline-none shadow-sm"
                  />
                </div>

                <button type="submit" className="btn-primary w-full py-3 text-xs shadow-sm">
                  <Tag className="h-4 w-4" /> Activate Coupon Code
                </button>
              </form>
            </div>

            {/* Active Coupons List (Open Hairline) */}
            <div className="lg:pl-8">
              <h3 className="font-tagline text-lg sm:text-xl font-bold text-[#141210]">Active Coupon Codes</h3>
              <p className="mt-1 text-xs text-[#5C4D3C]">Active codes applicable by store shoppers</p>

              <div className="mt-4 sm:mt-5 border-t border-b border-[rgba(122,91,50,0.18)] divide-y divide-[rgba(122,91,50,0.14)]">
                {Object.values(availableCoupons as Record<string, any>).map((c: any) => (
                  <div
                    key={c.code}
                    className="flex items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <span className="inline-block rounded-lg border border-dashed border-[#B68D52] bg-[#EFE8DC] px-2.5 py-0.5 font-mono text-xs font-bold text-[#7A5B32]">
                        {c.code}
                      </span>
                      <p className="mt-1 text-xs font-bold text-[#141210] truncate">{c.label}</p>
                      <p className="text-[10px] text-emerald-700 font-semibold">
                        {c.type === 'percent'
                          ? `${c.value}% discount`
                          : c.type === 'fixed'
                          ? `₹${c.value} discount`
                          : 'Free Delivery Across India'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.code)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-500 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 6: CUSTOMER REVIEWS MODERATION */}
        {/* ========================================================================= */}
        {activeTab === 'reviews' && (() => {
          const filteredCustomerReviews = customerReviews.filter((r) =>
            reviewStatusFilter === 'all' ? true : r.status === reviewStatusFilter
          )
          const approvedReviewsCount = customerReviews.filter((r) => r.status === 'approved').length
          const rejectedReviewsCount = customerReviews.filter((r) => r.status === 'rejected').length

          return (
            <div className="space-y-5 sm:space-y-6">
              {/* Summary & Controls (Open Hairline) */}
              <div className="border-b border-[rgba(122,91,50,0.2)] pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8C6D46]/25 bg-[#EFE8DC] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7A5B32]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Website Review Moderation</span>
                    </span>
                    <h3 className="mt-2 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                      Customer Reviews Queue
                    </h3>
                    <p className="text-xs text-[#5C4D3C] mt-0.5">
                      Users ke website reviews tabhi public ko dikhenge jab aap unhe <strong>Verify &amp; Post</strong> karenge.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchCustomerReviews}
                    disabled={isLoadingCustomerReviews}
                    className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-[rgba(122,91,50,0.28)] bg-[#FCF9F4] px-4 py-2 text-xs font-bold text-[#141210] hover:bg-[#EFE8DC] transition cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingCustomerReviews ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {/* Filter Pills */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: `All (${customerReviews.length})` },
                      { id: 'pending', label: `Pending Verification (${pendingReviewsCount})` },
                      { id: 'approved', label: `Posted Live (${approvedReviewsCount})` },
                      { id: 'rejected', label: `Rejected (${rejectedReviewsCount})` },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setReviewStatusFilter(pill.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                        reviewStatusFilter === pill.id
                          ? 'bg-[#D4AF78] text-[#141210] border border-[#B68D52]'
                          : 'border border-[rgba(122,91,50,0.22)] bg-[#FCF9F4] text-[#5C4D3C] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reviews List */}
              {isLoadingCustomerReviews && customerReviews.length === 0 ? (
                <div className="py-10 text-center text-xs font-semibold text-[#5C4D3C]">
                  Loading customer reviews...
                </div>
              ) : filteredCustomerReviews.length === 0 ? (
                <div className="border-t border-b border-[rgba(122,91,50,0.18)] py-12 text-center space-y-2">
                  <Star className="mx-auto h-8 w-8 text-[#D4AF78]" />
                  <h4 className="font-tagline text-lg font-bold text-[#141210]">
                    No Reviews in This Filter
                  </h4>
                  <p className="text-xs text-[#5C4D3C]">
                    Jab bhi koi user website par review submit karega, wo yahan verification ke liye show hoga.
                  </p>
                </div>
              ) : (
                <div className="grid gap-8 md:grid-cols-2">
                  {filteredCustomerReviews.map((rev) => {
                    const isUpdating = updatingReviewId === rev.id
                    const dateStr = (() => {
                      try {
                        return new Date(rev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      } catch {
                        return ''
                      }
                    })()

                    return (
                      <div
                        key={rev.id}
                        className="border-l-2 border-[#D4AF78]/70 pl-5 py-1 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1 text-[#D97706]">
                              {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                                <Star key={i} className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
                              ))}
                              <span className="ml-1.5 text-[11px] font-bold text-[#141210]">
                                {rev.rating}/5
                              </span>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                rev.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : rev.status === 'rejected'
                                  ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {rev.status === 'approved'
                                ? 'Posted Live'
                                : rev.status === 'rejected'
                                ? 'Rejected'
                                : 'Pending Verification'}
                            </span>
                          </div>

                          {rev.title && (
                            <h4 className="mt-2.5 font-tagline text-base font-bold text-[#141210]">
                              {rev.title}
                            </h4>
                          )}
                          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#3B3026]">
                            &ldquo;{rev.text}&rdquo;
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[#5C4D3C]">
                            <span className="font-bold text-[#141210]">{rev.author}</span>
                            {rev.city && <span>• {rev.city}</span>}
                            {rev.productName && (
                              <span className="rounded-full bg-[#EFE8DC] px-2 py-0.5 text-[10px] font-bold text-[#7A5B32]">
                                {rev.productName}
                              </span>
                            )}
                            {dateStr && <span className="ml-auto text-[10px]">{dateStr}</span>}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t border-[rgba(122,91,50,0.16)] pt-3">
                          {rev.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleModerateReview(rev.id, 'approved')}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-60"
                            >
                              {isUpdating ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              <span>Verify &amp; Post</span>
                            </button>
                          )}
                          {rev.status === 'approved' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleModerateReview(rev.id, 'pending')}
                              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer disabled:opacity-60"
                            >
                              <span>Unpublish</span>
                            </button>
                          )}
                          {rev.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleModerateReview(rev.id, 'rejected')}
                              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-60"
                            >
                              <X className="h-3 w-3" />
                              <span>Reject</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handleDeleteCustomerReview(rev.id)}
                            className="ml-auto grid h-8 w-8 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-500 hover:text-white transition cursor-pointer disabled:opacity-60"
                            title="Delete review"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })()}

        {/* ========================================================================= */}
        {/* TAB 7: MAKERS & AQUARISTS COLLECTIVE (DYNAMIC FROM LIVE DB PRODUCTS) */}
        {/* ========================================================================= */}
        {activeTab === 'artisans' && (() => {
          const studioMap = new Map<
            string,
            {
              name: string
              categories: Set<string>
              items: number
              department: 'crafts' | 'aquarium' | 'both'
            }
          >()

          for (const p of products) {
            const isAqua =
              p.department === 'aquarium' || allAquariumCategories.includes(p.category)
            if (isAqua && adminWorld !== 'aquarium') continue
            if (!isAqua && adminWorld !== 'crafts') continue

            const name =
              (p.artisanName || '').trim() ||
              (isAqua ? 'Acquario Tropicale Studio' : 'NP Atelier Craft Studio')
            const existing = studioMap.get(name)
            if (existing) {
              existing.items += 1
              if (p.category) existing.categories.add(p.category)
            } else {
              studioMap.set(name, {
                name,
                categories: new Set(p.category ? [p.category] : []),
                items: 1,
                department: isAqua ? 'aquarium' : 'crafts',
              })
            }
          }

          const studioList = Array.from(studioMap.values())
          const founderCard =
            adminWorld === 'aquarium'
              ? {
                  name: 'S. Nandan Verma',
                  specialty: 'Co-Founder • Aquarist & Living Waters Curator',
                  location: 'Patna Nature Studio',
                  status: 'Lead Aquarist',
                }
              : {
                  name: 'Poonam Verma',
                  specialty: 'Founder • Lead Resin Artist & Craft Educator',
                  location: 'NP Atelier Studio, Patna',
                  status: 'Founder Studio',
                }

          return (
            <div className="space-y-6">
              <div className="border-b border-[rgba(122,91,50,0.2)] pb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                    {founderCard.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#5C4D3C] mt-0.5">
                    {founderCard.specialty} • {founderCard.location}
                  </p>
                </div>
                <span className="text-[11px] font-black uppercase tracking-wider text-[#7A5B32]">
                  {founderCard.status}
                </span>
              </div>

              {studioList.length === 0 ? (
                <div className="border-t border-b border-[rgba(122,91,50,0.18)] py-10 text-center text-xs text-[#5C4D3C]">
                  No active maker studios in this department yet. Products you publish will populate studio breakdowns automatically.
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {studioList.map((studio) => (
                    <div key={studio.name} className="border-t border-[rgba(122,91,50,0.2)] pt-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          Verified Live Studio
                        </span>
                        <span className="text-xs font-bold text-[#7A5B32]">
                          {studio.items} {studio.items === 1 ? 'Offering' : 'Offerings'}
                        </span>
                      </div>
                      <h4 className="mt-2.5 sm:mt-3 font-tagline text-lg sm:text-xl font-bold text-[#141210]">
                        {studio.name}
                      </h4>
                      <p className="mt-1 text-xs font-semibold text-[#5C4D3C] line-clamp-2">
                        {Array.from(studio.categories).join(' • ') || 'Handcrafted Editions'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })()}
      </div>

      {/* ========================================================================= */}
      {/* ADD / EDIT PRODUCT MODAL (COMPLETE WITH FISH & AQUARIUM & CRAFTS SUPPORT) */}
      {/* ========================================================================= */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/55 p-2.5 sm:p-4 overflow-hidden">
          <div className="relative my-auto w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl sm:rounded-[2.2rem] bg-[#FCF9F4] border border-[rgba(122,91,50,0.24)] shadow-[0_25px_60px_rgba(20,18,16,0.22)]">
            <button
              type="button"
              onClick={() => setIsProductModalOpen(false)}
              className="absolute right-3.5 top-3.5 sm:right-5 sm:top-5 grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FAF6EF] text-[#141210] hover:bg-[#EFE8DC] hover:border-[#8C6834] z-10 transition shadow-xs cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="shrink-0 border-b border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-4 sm:p-6 pr-12">
              <span className="section-eyebrow">Catalog Product Management</span>
              <h3 className="mt-1 sm:mt-2 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                {editingProduct ? 'Edit Product Details' : 'Add New Offering'}
              </h3>
            </div>

            <form onSubmit={handleProductSubmit} className="flex-1 min-h-0 space-y-3.5 sm:space-y-4 p-3.5 sm:p-6 sidebar-scroller">
              {/* Department Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#141210]">Department</label>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const newDeptCats = allAquariumCategories
                      setProductForm({
                        ...productForm,
                        department: 'aquarium',
                        category: isCustomCategory ? productForm.category : (newDeptCats[0] || aquariumCategories[0]),
                      })
                    }}
                    className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border p-2 sm:p-2.5 text-xs font-bold transition ${
                      productForm.department === 'aquarium'
                        ? 'border-cyan-600 bg-cyan-700 text-white shadow-sm'
                        : 'border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <Fish className="h-4 w-4 shrink-0" />
                    <span className="truncate">Living Aquatics</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const newDeptCats = allCraftCategories
                      setProductForm({
                        ...productForm,
                        department: 'crafts',
                        category: isCustomCategory ? productForm.category : (newDeptCats[0] || craftCategories[0]),
                      })
                    }}
                    className={`flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl border p-2 sm:p-2.5 text-xs font-bold transition ${
                      productForm.department === 'crafts'
                        ? 'border-[#855a10] bg-[#855a10] text-white shadow-sm'
                        : 'border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] text-[#141210] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <Palette className="h-4 w-4 shrink-0" />
                    <span className="truncate">Handmade Crafts</span>
                  </button>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#141210]">Product Title</label>
                <input
                  required
                  value={productForm.title}
                  onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                  placeholder={
                    productForm.department === 'aquarium'
                      ? 'e.g. Royal Blue Diamond Discus Pair'
                      : 'e.g. Scalloped Floral Resin Serving Tray'
                  }
                  className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-semibold text-[#141210] outline-none focus:border-[#8C6834] shadow-sm"
                />
              </div>

              {/* Category-Wise Selection Hub */}
              <div className="rounded-2xl border border-[rgba(122,91,50,0.22)] bg-[#FAF6EF] p-3 sm:p-4 space-y-3 sm:space-y-3.5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#7A5B32] shrink-0" />
                    <div>
                      <span className="text-xs font-extrabold text-[#141210]">Product Category (Category-Wise)</span>
                      <p className="text-[10px] text-[#5C4D3C]">Organize product category-wise or create a brand new category</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isCustomCategory) {
                        setIsCustomCategory(true)
                        setCustomCategoryInput('')
                      } else {
                        setIsCustomCategory(false)
                        setProductForm((prev) => ({
                          ...prev,
                          category: activeDepartmentCategories[0] || (productForm.department === 'aquarium' ? aquariumCategories[0] : craftCategories[0]),
                        }))
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#B68D52]/40 bg-[#FAF0D8] px-2.5 py-1 text-[11px] font-bold text-[#7A5B32] hover:bg-[#EFE4C8] transition shadow-xs shrink-0 self-start sm:self-auto"
                  >
                    {isCustomCategory ? (
                      <>
                        <RefreshCw className="h-3 w-3" />
                        <span>Select Existing</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>+ Custom Category</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Quick Category Chips */}
                {!isCustomCategory && (
                  <div>
                    <label className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-[#5C4D3C]">
                      Pick Category ({activeDepartmentCategories.length} Available):
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                      {activeDepartmentCategories.map((c) => {
                        const isSelected = productForm.category === c
                        const isAqua = productForm.department === 'aquarium'
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setProductForm({ ...productForm, category: c })}
                            className={`rounded-xl px-2.5 py-1 text-[11px] font-bold transition flex items-center gap-1.5 ${
                              isSelected
                                ? isAqua
                                  ? 'bg-cyan-700 text-white shadow-xs'
                                  : 'bg-[#855a10] text-white shadow-xs'
                                : 'border border-[rgba(122,91,50,0.22)] bg-[#F5F0E8] text-[#5C4D3C] hover:bg-[#EFE8DC] hover:text-[#141210]'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                            <span>{c}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Category Dropdown or Custom Input */}
                {isCustomCategory ? (
                  <div className="rounded-xl border border-dashed border-[rgba(122,91,50,0.35)] bg-[#F5F0E8] p-3 space-y-1">
                    <label className="block text-[11px] font-bold text-[#7A5B32]">
                      Enter Custom Category Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      required
                      type="text"
                      value={customCategoryInput}
                      onChange={(e) => {
                        setCustomCategoryInput(e.target.value)
                        setProductForm({ ...productForm, category: e.target.value })
                      }}
                      placeholder={
                        productForm.department === 'aquarium'
                          ? 'e.g. Freshwater Shrimp, Terrarium Kits, Coral Frags'
                          : 'e.g. Resin Clocks, Polymer Clay Jewelry, Handmade Candles'
                      }
                      className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#FCF9F4] px-3 text-xs font-bold text-[#141210] outline-none focus:border-[#8C6834] shadow-sm"
                    />
                    <p className="text-[10px] text-[#5C4D3C]">
                      This category will appear live in catalog filters, admin analytics, and navigation.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#141210]">
                      Selected Category Dropdown
                    </label>
                    <AtelierSelect
                      value={productForm.category}
                      onChange={(val) => {
                        if (val === '__NEW_CUSTOM_CATEGORY__') {
                          setIsCustomCategory(true)
                          setCustomCategoryInput('')
                        } else {
                          setProductForm({ ...productForm, category: val })
                        }
                      }}
                      size="sm"
                      searchable={activeDepartmentCategories.length > 6}
                      searchPlaceholder="Search category..."
                      ariaLabel="Product category"
                      className="w-full"
                      options={[
                        ...activeDepartmentCategories.map((c) => ({ value: c, label: c })),
                        { value: '__NEW_CUSTOM_CATEGORY__', label: '+ Create a New Custom Category...' },
                      ]}
                    />
                  </div>
                )}

                {/* Subcategory / Micro-tag input */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-[#141210]">
                      Subcategory / Specific Type <span className="text-[10px] font-normal text-[#5C4D3C]">(Optional)</span>
                    </label>
                    <span className="text-[10px] text-[#5C4D3C] hidden sm:inline">e.g. Serving Tray, Studs, Discus Pair</span>
                  </div>
                  <input
                    type="text"
                    value={productForm.subCategory}
                    onChange={(e) => setProductForm({ ...productForm, subCategory: e.target.value })}
                    placeholder={
                      productForm.department === 'aquarium'
                        ? 'e.g. Discus Cichlid, Nano Rimless 60P, External Canister'
                        : 'e.g. Scalloped Floral Tray, Silk Bangles, Soy Wax Candle'
                    }
                    className="h-9 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-medium text-[#141210] outline-none focus:border-[#8C6834] shadow-xs"
                  />
                </div>
              </div>

              {/* Price & Stock Inventory Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141210]">Price (₹ INR)</label>
                  <input
                    required
                    type="number"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    placeholder="899"
                    className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-bold text-[#141210] outline-none shadow-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#141210]">Stock Inventory</label>
                  <input
                    required
                    type="number"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    placeholder="25"
                    className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-bold text-[#141210] outline-none shadow-sm"
                  />
                </div>
              </div>

              {/* Badges */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#141210]">Badges (comma-separated)</label>
                <input
                  value={(productForm.badges || []).join(', ')}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      badges: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Live Arrival Guarantee, Captive Bred, Handmade"
                  className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] px-3 text-xs font-bold text-[#141210] outline-none shadow-sm"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-xs font-bold text-[#141210]">Description</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Materials, origin, care specifications, or styling notes..."
                  className="w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#F5F0E8] p-3 text-xs font-medium text-[#141210] outline-none shadow-sm"
                />
              </div>

              {/* Aquatic Parameters Section (Only shown if department === 'aquarium') */}
              {productForm.department === 'aquarium' && (
                <div className="rounded-2xl border border-cyan-600/35 bg-cyan-50/75 p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-cyan-900">
                    <Fish className="h-4 w-4 text-cyan-700" />
                    <span>Aquatic Parameters &amp; Transit Specs</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-cyan-900 mb-1">Water Type</label>
                      <AtelierSelect
                        value={productForm.aquaticSpecs?.waterType || 'Freshwater'}
                        onChange={(val) =>
                          setProductForm({
                            ...productForm,
                            aquaticSpecs: {
                              ...productForm.aquaticSpecs,
                              waterType: val as any,
                            },
                          })
                        }
                        theme="cyan"
                        size="sm"
                        ariaLabel="Water Type"
                        className="w-full h-9 rounded-lg"
                        options={['Freshwater', 'Saltwater / Marine', 'Brackish']}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-cyan-900 mb-1">Care Level</label>
                      <AtelierSelect
                        value={productForm.aquaticSpecs?.careLevel || 'Easy'}
                        onChange={(val) =>
                          setProductForm({
                            ...productForm,
                            aquaticSpecs: {
                              ...productForm.aquaticSpecs,
                              careLevel: val as any,
                            },
                          })
                        }
                        theme="cyan"
                        size="sm"
                        ariaLabel="Care Level"
                        className="w-full h-9 rounded-lg"
                        options={['Easy', 'Moderate', 'Expert']}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-cyan-900 mb-1">Min Tank Size / Volume</label>
                      <input
                        value={productForm.aquaticSpecs?.tankSize || ''}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            aquaticSpecs: {
                              ...productForm.aquaticSpecs,
                              tankSize: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. 50 Liters+"
                        className="h-9 w-full rounded-lg border border-cyan-700/35 bg-[#FCF9F4] px-2.5 text-xs text-[#141210] focus:border-cyan-700 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-cyan-900 mb-1">Dimensions / Specs</label>
                      <input
                        value={productForm.aquaticSpecs?.dimensions || ''}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            aquaticSpecs: {
                              ...productForm.aquaticSpecs,
                              dimensions: e.target.value,
                            },
                          })
                        }
                        placeholder="e.g. 60x30x36cm or 1200L/H"
                        className="h-9 w-full rounded-lg border border-cyan-700/35 bg-[#FCF9F4] px-2.5 text-xs text-[#141210] focus:border-cyan-700 outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Product Images (Minimum 1, Maximum 5) */}
              <div className="space-y-3 rounded-2xl border border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#141210]">
                      Product Images <span className="text-[#7A5B32]">(Min 1, Max 5)</span>
                    </label>
                    <p className="text-[11px] text-[#6B5B4A]">
                      Upload up to 5 photos to Cloudinary or add URLs. First photo is the main cover.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        productForm.images.length >= 1
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-amber-300 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {productForm.images.length} / 5 Photos
                    </span>
                    {productForm.images.length > 0 && !isUploadingImage && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductForm({ ...productForm, image: '', images: [] })
                          setIsImagePreviewLoading(false)
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FCF9F4] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5B32] hover:bg-[#EFE8DC] transition cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                        <span>Clear All</span>
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="file"
                  multiple
                  ref={productFileInputRef}
                  onChange={handleProductImageUpload}
                  accept="image/*"
                  className="hidden"
                />

                {/* Primary Preview + Multi-File Drag & Drop Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-[128px_1fr] gap-3 items-stretch">
                  {/* Cover Preview Box with Skeleton Loader */}
                  <div className="relative h-32 w-full sm:w-32 shrink-0 overflow-hidden rounded-2xl border border-[rgba(122,91,50,0.24)] bg-[#EFE8DC]/70 flex items-center justify-center">
                    {isUploadingImage && productForm.images.length === 0 ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#EFE8DC] animate-pulse p-2 text-center">
                        <div className="h-8 w-8 rounded-full bg-[#D4AF78]/35 grid place-items-center">
                          <Loader2 className="h-4 w-4 animate-spin text-[#7A5B32]" />
                        </div>
                        <span className="text-[10px] font-bold text-[#7A5B32] leading-tight">
                          Uploading...
                        </span>
                      </div>
                    ) : productForm.images[0] ? (
                      <>
                        {isImagePreviewLoading && (
                          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-[#E8DFD1] animate-pulse">
                            <ImageIcon className="h-5 w-5 text-[#8C6834]/60" />
                            <div className="h-1.5 w-12 rounded-full bg-[#8C6834]/25" />
                          </div>
                        )}
                        <img
                          src={productForm.images[0]}
                          alt="Cover preview"
                          onLoad={() => setIsImagePreviewLoading(false)}
                          onError={(e) => {
                            setIsImagePreviewLoading(false)
                            e.currentTarget.src = fallbackCraftImage
                          }}
                          className={`h-full w-full object-cover transition-opacity duration-300 ${
                            isImagePreviewLoading ? 'opacity-0' : 'opacity-100'
                          }`}
                        />
                        {!isImagePreviewLoading && (
                          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#141210]/80 px-2 py-0.5 text-[9px] font-bold text-[#D4AF78] backdrop-blur-xs">
                            Cover #1
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center text-[#8C6834]/75">
                        <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#FCF9F4] border border-[rgba(122,91,50,0.18)]">
                          <ImageIcon className="h-4 w-4" />
                        </div>
                        <span className="text-[10px] font-semibold leading-tight">Cover Required</span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Multi-Image Dropzone */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      !isUploadingImage &&
                      productForm.images.length < 5 &&
                      productFileInputRef.current?.click()
                    }
                    onKeyDown={(e) => {
                      if (
                        (e.key === 'Enter' || e.key === ' ') &&
                        !isUploadingImage &&
                        productForm.images.length < 5
                      ) {
                        e.preventDefault()
                        productFileInputRef.current?.click()
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      if (!isUploadingImage && productForm.images.length < 5) setIsDraggingImage(true)
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      setIsDraggingImage(false)
                    }}
                    onDrop={handleProductImageDrop}
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-4 text-center transition ${
                      productForm.images.length >= 5
                        ? 'border-[rgba(122,91,50,0.18)] bg-[#EFE8DC]/50 opacity-75 cursor-not-allowed'
                        : isDraggingImage
                        ? 'border-[#8C6834] bg-[#D4AF78]/20 cursor-pointer'
                        : 'border-[rgba(122,91,50,0.28)] bg-[#FCF9F4] hover:border-[#8C6834] hover:bg-[#F5F0E8] cursor-pointer'
                    } ${isUploadingImage ? 'pointer-events-none opacity-80' : ''}`}
                  >
                    <div className="mb-2 grid h-9 w-9 place-items-center rounded-full bg-[#EFE8DC] text-[#7A5B32]">
                      {isUploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </div>
                    <p className="text-xs font-bold text-[#141210]">
                      {isUploadingImage
                        ? `Uploading ${uploadingSlotsCount || 1} photo(s) to Cloudinary...`
                        : productForm.images.length >= 5
                        ? 'All 5 photo slots filled'
                        : isDraggingImage
                        ? 'Drop up to 5 photos here'
                        : `Click or drag & drop (${5 - productForm.images.length} slot${
                            5 - productForm.images.length === 1 ? '' : 's'
                          } left)`}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#6B5B4A]">
                      Select 1 to 5 photos (PNG, JPG, WEBP) • Auto-uploaded to Cloudinary
                    </p>
                  </div>
                </div>

                {/* 5-Slot Visual Gallery Strip with Per-Slot Skeleton Loaders */}
                <div className="grid grid-cols-5 gap-2">
                  {[0, 1, 2, 3, 4].map((slotIdx) => {
                    const imgUrl = productForm.images[slotIdx]
                    const isSlotUploading =
                      !imgUrl &&
                      isUploadingImage &&
                      slotIdx >= productForm.images.length &&
                      slotIdx < productForm.images.length + uploadingSlotsCount

                    if (imgUrl) {
                      return (
                        <div
                          key={`slot-${slotIdx}`}
                          className={`group relative aspect-square overflow-hidden rounded-xl border bg-[#EFE8DC] ${
                            slotIdx === 0
                              ? 'border-[#8C6834] ring-2 ring-[#D4AF78]/50'
                              : 'border-[rgba(122,91,50,0.24)]'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`Product photo ${slotIdx + 1}`}
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.src = fallbackCraftImage
                            }}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImageAt(slotIdx)}
                            aria-label={`Remove photo ${slotIdx + 1}`}
                            className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-[#141210]/80 text-white hover:bg-rose-600 transition cursor-pointer shadow-xs"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          {slotIdx === 0 ? (
                            <span className="absolute bottom-1 left-1 rounded-full bg-[#141210]/85 px-1.5 py-0.5 text-[8px] font-bold text-[#D4AF78]">
                              Main
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetCoverImage(slotIdx)}
                              title="Set as main cover photo"
                              className="absolute bottom-1 left-1 rounded-full bg-[#141210]/75 px-1.5 py-0.5 text-[8px] font-bold text-[#FCF9F4] hover:bg-[#8C6834] transition cursor-pointer opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              Set Main
                            </button>
                          )}
                        </div>
                      )
                    }

                    if (isSlotUploading) {
                      return (
                        <div
                          key={`slot-skeleton-${slotIdx}`}
                          className="aspect-square rounded-xl border border-[#8C6834]/35 bg-[#E8DFD1] animate-pulse flex flex-col items-center justify-center gap-1 p-1 text-center"
                        >
                          <Loader2 className="h-4 w-4 animate-spin text-[#7A5B32]" />
                          <span className="text-[8px] font-bold text-[#7A5B32]">Uploading</span>
                        </div>
                      )
                    }

                    return (
                      <button
                        key={`slot-empty-${slotIdx}`}
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => productFileInputRef.current?.click()}
                        className="aspect-square rounded-xl border border-dashed border-[rgba(122,91,50,0.28)] bg-[#FCF9F4] hover:border-[#8C6834] hover:bg-[#EFE8DC]/60 flex flex-col items-center justify-center gap-0.5 text-[#8C6834] transition cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span className="text-[9px] font-bold">
                          {slotIdx === 0 ? 'Pic 1 *' : `Pic ${slotIdx + 1}`}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Add Image by URL Row */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C6834]" />
                    <input
                      type="url"
                      value={imageUrlInput}
                      disabled={productForm.images.length >= 5}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddImageUrl()
                        }
                      }}
                      placeholder={
                        productForm.images.length >= 5
                          ? 'Maximum 5 images reached'
                          : 'Or paste Cloudinary / image URL & click + Add'
                      }
                      className="h-10 w-full rounded-xl border border-[rgba(122,91,50,0.24)] bg-[#FCF9F4] pl-9 pr-3 text-xs text-[#141210] outline-none focus:border-[#8C6834] shadow-xs disabled:opacity-60"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    disabled={!imageUrlInput.trim() || productForm.images.length >= 5}
                    className="h-10 shrink-0 rounded-xl border border-[rgba(122,91,50,0.3)] bg-[#EFE8DC] px-3.5 text-xs font-bold text-[#141210] hover:bg-[#D4AF78] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    + Add URL
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2 sm:pt-3">
                <button
                  type="submit"
                  disabled={isSavingProduct || isUploadingImage}
                  className="btn-primary w-full py-3 sm:py-3.5 text-xs shadow-glow inline-flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSavingProduct ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{editingProduct ? 'Saving Changes...' : 'Publishing Product...'}</span>
                    </>
                  ) : (
                    <span>{editingProduct ? 'Save Product Changes' : 'Publish Product to Live Store'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ORDER DETAILS MODAL */}
      {/* ========================================================================= */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141210]/55 p-2.5 sm:p-4 overflow-hidden">
          <div className="relative my-auto w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl sm:rounded-[2.2rem] bg-[#FCF9F4] border border-[rgba(122,91,50,0.24)] shadow-[0_25px_60px_rgba(20,18,16,0.22)]">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="absolute right-3.5 top-3.5 sm:right-5 sm:top-5 grid h-8 w-8 sm:h-9 sm:w-9 place-items-center rounded-full border border-[rgba(122,91,50,0.24)] bg-[#FAF6EF] text-[#141210] hover:bg-[#EFE8DC] hover:border-[#8C6834] z-10 transition shadow-xs cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="shrink-0 border-b border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-4 sm:p-6 pr-12">
              <span className="section-eyebrow">Order Inspection &amp; Tracking</span>
              <h3 className="mt-1 sm:mt-2 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                Order #{selectedOrder.orderId}
              </h3>
              <p className="text-xs text-[#5C4D3C]">Placed on {selectedOrder.date}</p>
            </div>

            <div className="flex-1 min-h-0 space-y-3.5 sm:space-y-4 p-4 sm:p-6 text-xs sidebar-scroller">
              {/* Customer Info */}
              <div className="rounded-2xl border border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-3.5 sm:p-4 shadow-sm">
                <h4 className="font-bold text-[#141210]">Customer &amp; Shipping Destination</h4>
                <p className="mt-1.5 text-[#141210] font-semibold">{selectedOrder.customer?.fullName}</p>
                <p className="text-[#5C4D3C]">{selectedOrder.customer?.email}</p>
                <p className="text-[#5C4D3C]">{selectedOrder.customer?.phone}</p>
                <p className="text-[#5C4D3C]">{selectedOrder.customer?.address}</p>
                <p className="text-[#5C4D3C]">{selectedOrder.customer?.city}</p>
                {selectedOrder.deliveryRegion && (
                  <div className="mt-2 pt-2 border-t border-[rgba(122,91,50,0.16)] flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#5C4D3C]">Regional Delivery:</span>
                    <span className="font-bold text-[#7A5B32] bg-[#EFE8DC] border border-[rgba(122,91,50,0.25)] px-2 py-0.5 rounded-full">
                      {selectedOrder.deliveryRegion} Zone (₹{selectedOrder.deliveryFee ?? selectedOrder.shipping ?? 0})
                    </span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="rounded-2xl border border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-3.5 sm:p-4 shadow-sm">
                <h4 className="font-bold text-[#141210]">Ordered Items ({selectedOrder.items?.length || 1})</h4>
                <div className="mt-3 space-y-2">
                  {selectedOrder.items?.map((item: any, i: number) => {
                    const isAqua = item.department === 'aquarium' || aquariumCategories.includes(item.category)
                    return (
                      <div key={i} className="flex items-center justify-between gap-2 border-b border-[rgba(122,91,50,0.14)] pb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.image}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-10 w-10 shrink-0 rounded-lg object-cover border border-[rgba(122,91,50,0.22)]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-[#141210] truncate">{item.title}</p>
                              {isAqua && (
                                <span className="rounded-full bg-cyan-100 px-1.5 py-0.2 text-[8px] font-bold text-cyan-800 shrink-0">
                                  Aquatic
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-emerald-700 font-semibold">
                              {item.quantity}x @ {item.price}
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-[#7A5B32] shrink-0">{item.price}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Total & Status */}
              <div className="flex items-center justify-between rounded-xl border border-[rgba(122,91,50,0.2)] bg-[#FAF6EF] p-3 text-sm font-bold text-[#141210] shadow-sm">
                <div>
                  <span>Total Amount</span>
                  <span
                    className={`ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      selectedOrder.paymentStatus === 'Paid'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                        : 'bg-amber-50 border-amber-300 text-amber-800'
                    }`}
                  >
                    {selectedOrder.paymentStatus === 'Paid' ? 'Paid ✓' : 'Unpaid'}
                  </span>
                </div>
                <span className="text-[#7A5B32]">₹{selectedOrder.total?.toFixed(0)}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedOrder.status === 'Pending Confirmation' && (
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(selectedOrder.orderId, 'Order Confirmed')
                      setSelectedOrder((prev: any) => (prev ? { ...prev, status: 'Order Confirmed' } : null))
                    }}
                    className="sm:col-span-2 w-full rounded-xl bg-emerald-600 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-emerald-700 transition cursor-pointer"
                  >
                    ✓ Confirm Order &amp; Send Confirmation Email
                  </button>
                )}

                <a
                  href={buildCustomerUpiWhatsAppUrl({
                    customerPhone: selectedOrder.customer?.phone,
                    customerName: selectedOrder.customer?.fullName,
                    orderId: selectedOrder.orderId,
                    amount: Number(selectedOrder.total) || 0,
                    upiId: branding?.upiId || '',
                    payeeName: branding?.upiPayeeName || branding?.siteName || 'NP Atelier',
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF78] py-2.5 px-3 text-xs font-bold text-[#141210] shadow-sm hover:bg-[#E5C18A] transition cursor-pointer"
                >
                  Send UPI Link on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const nextPay = selectedOrder.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid'
                    updateOrderPaymentStatus(selectedOrder.orderId, nextPay)
                    setSelectedOrder((prev: any) => (prev ? { ...prev, paymentStatus: nextPay } : null))
                  }}
                  className={`rounded-xl py-2.5 px-3 text-xs font-bold border shadow-sm transition cursor-pointer ${
                    selectedOrder.paymentStatus === 'Paid'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {selectedOrder.paymentStatus === 'Paid' ? 'Payment Received ✓ (Undo)' : 'Mark Payment as Paid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
