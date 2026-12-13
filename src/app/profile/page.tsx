"use client"

import { useState, useEffect, Suspense, useMemo } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  MapPin,
  Package,
  Heart,
  Phone,
  Mail,
  Truck,
  Store,
  LogOut,
  ShieldCheck,
  Calendar,
  ChevronRight,
  ShoppingBag,
  MessageCircle,
  LayoutDashboard,
  Save,
  Clock,
  Sparkles,
  Compass,
  Check,
  LogIn,
  RefreshCw,
} from 'lucide-react'
import { useMarketplace, DEFAULT_PATRON_USER } from '../../context/MarketplaceContext'
import { lookupPincode } from '../../utils/pincodeLookup'
import { getSavedShippingAddress, saveShippingAddress } from '../../utils/addressStorage'
import ToastContainer from '../../components/ToastContainer'
import { BrandTitle } from '../../components/BrandTypography'
import AtelierSelect from '../../components/AtelierSelect'
import ProfileLoading from './loading'
import { INDIAN_STATES_AND_UTS } from '../../data/indianStates'

const UpiPayModal = dynamic(() => import('../../components/UpiPayModal'), {
  ssr: false,
})

function ProfileContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialTabParam = searchParams.get('tab')

  const {
    user,
    branding,
    updateUser,
    logout,
    orders,
    refreshOrders,
    wishlistedProducts,
    cartCount,
    addToCart,
    showToast,
    login,
    triggerGlobalLoader,
    setIsAuthOpen,
  } = useMarketplace()

  const currentUser = user || DEFAULT_PATRON_USER

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist' | 'concierge'>('profile')
  const [isLocatingPin, setIsLocatingPin] = useState(false)
  const [pinStatus, setPinStatus] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)
  const [payOrder, setPayOrder] = useState<any>(null)

  // Synchronize initial tab from URL search parameters (e.g. ?tab=orders)
  useEffect(() => {
    if (initialTabParam === 'orders' || initialTabParam === 'wishlist' || initialTabParam === 'concierge') {
      setActiveTab(initialTabParam)
    } else {
      setActiveTab('profile')
    }
  }, [initialTabParam])

  useEffect(() => {
    if (activeTab === 'orders' && refreshOrders) {
      refreshOrders()
    }
  }, [activeTab, refreshOrders])

  // Profile Form State
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    address: '',
    pincode: '',
    city: '',
    state: '',
  })

  useEffect(() => {
    const saved = getSavedShippingAddress()
    if (saved && (saved.address || saved.phone || saved.fullName)) {
      setFormState({
        name: saved.fullName || currentUser?.name || '',
        phone: saved.phone || currentUser?.phone || '',
        address: saved.address || currentUser?.address || '',
        pincode: saved.zip || currentUser?.pincode || '',
        city: saved.city || currentUser?.city || '',
        state: saved.state || currentUser?.state || '',
      })
    } else if (currentUser) {
      setFormState({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        address: currentUser.address || '',
        pincode: currentUser.pincode || '',
        city: currentUser.city || '',
        state: currentUser.state || '',
      })
    }
  }, [currentUser])

  // Live 6-digit Indian PIN code auto-lookup
  const handlePincodeChange = async (pinRaw: string) => {
    const cleanPin = pinRaw.replace(/[^0-9]/g, '').slice(0, 6)
    setFormState((prev) => ({ ...prev, pincode: cleanPin }))

    if (cleanPin.length === 6) {
      setIsLocatingPin(true)
      setPinStatus('Detecting City & State...')
      try {
        const details = await lookupPincode(cleanPin)
        if (details && details.success) {
          setFormState((prev) => ({
            ...prev,
            pincode: cleanPin,
            city: details.city,
            state: details.state,
          }))
          setPinStatus(`Auto-detected: ${details.city}, ${details.state}`)
          showToast?.({
            title: 'Location Resolved',
            message: `PIN ${cleanPin} mapped to ${details.city}, ${details.state}.`,
            type: 'info',
          })
        } else {
          setPinStatus('Could not resolve PIN automatically. Enter City & State manually.')
        }
      } catch {
        setPinStatus('Please enter City & State manually.')
      } finally {
        setIsLocatingPin(false)
      }
    } else {
      setPinStatus(null)
    }
  }

  // Handle saving customer profile
  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setTimeout(() => {
      const cleanData = {
        name: formState.name.trim(),
        phone: formState.phone.trim(),
        address: formState.address.trim(),
        pincode: formState.pincode.trim(),
        city: formState.city.trim(),
        state: formState.state.trim(),
      }
      updateUser(cleanData)
      saveShippingAddress({
        fullName: cleanData.name,
        phone: cleanData.phone,
        address: cleanData.address,
        city: cleanData.city,
        state: cleanData.state,
        zip: cleanData.pincode,
      })
      setIsSaving(false)
      setSavedSuccess(true)
      setTimeout(() => setSavedSuccess(false), 3000)
    }, 250)
  }

  // Filter orders placed strictly by the currently signed-in customer
  const userOrders = useMemo(() => {
    const targetEmail = (user?.email || '').toLowerCase().trim()
    const targetPhone = (user?.phone || '').replace(/[^0-9]/g, '')
    const isSignedInUser = Boolean(targetEmail && targetEmail !== 'patron@npatelier.in')

    if (!isSignedInUser) {
      return []
    }

    return orders.filter((order: any) => {
      const custEmail = (order.customer?.userEmail || order.customer?.email || '').toLowerCase().trim()
      const custPhone = (order.customer?.phone || '').replace(/[^0-9]/g, '')

      // 1. Strict email match for signed-in account
      if (custEmail && custEmail === targetEmail) {
        return true
      }

      // 2. Fallback phone match only if order has no distinct email
      if ((!custEmail || custEmail === 'patron@npatelier.in') && targetPhone && custPhone && custPhone === targetPhone) {
        return true
      }

      return false
    })
  }, [orders, user])

  const isAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'Master Admin & Creator Ops' ||
    currentUser?.email === 'npatelierindia@gmail.com'

  // Full Customer Profile Page
  return (
    <div className="min-h-screen bg-[#F5F0E8] text-[#141210] pb-24">
      <ToastContainer />

      {/* Open Hairline Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[rgba(122,91,50,0.18)] bg-[#F5F0E8]/97">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 text-xs font-bold text-[#141210] hover:opacity-75 transition"
            >
              <ArrowLeft className="h-4 w-4 text-[#141210] transition-transform group-hover:-translate-x-0.5" />
              <span>Back to Storefront</span>
            </Link>

            <div className="hidden sm:block h-4 w-px bg-[rgba(20,18,16,0.2)]" />

            <span className="hidden sm:inline-flex items-center text-lg font-bold tracking-tight text-[#141210]">
              <BrandTitle siteName={branding?.siteName || 'NP Atelier'} />
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:opacity-75 transition"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-[#141210]" />
                <span className="hidden md:inline">Admin Console</span>
              </Link>
            )}

            {user ? (
              <button
                type="button"
                onClick={() => {
                  logout(() => {
                    router.push('/')
                  })
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-900 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthOpen(true)}
                className="btn-primary py-1.5 px-4 text-xs font-bold shadow-xs cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Open-Canvas Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        {/* Open-Canvas Patron Header (Zero Outer Box) */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-8 border-b border-[rgba(122,91,50,0.2)]">
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-6 text-center sm:text-left">
            {/* Avatar Circle */}
            <div className="relative shrink-0">
              {currentUser.avatarImage ? (
                <img
                  src={currentUser.avatarImage}
                  alt={currentUser.name}
                  className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-cover ring-1 ring-[#141210]/45 ring-offset-4 ring-offset-[#F5F0E8]"
                />
              ) : (
                <div className="grid h-20 w-20 sm:h-24 sm:w-24 place-items-center rounded-full bg-[#EFE8DC] text-2xl sm:text-3xl font-tagline font-bold text-[#141210] ring-1 ring-[#141210]/45 ring-offset-4 ring-offset-[#F5F0E8]">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-[#F5F0E8] text-[#141210] border border-[rgba(20,18,16,0.3)]">
                <Sparkles className="h-3 w-3" />
              </div>
            </div>

            {/* Patron Identity Typography */}
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#141210]" />
                <span>{isAdmin ? 'Administrator & Studio Creator' : 'Artisan Patron & Collector'}</span>
              </div>

              <h1 className="mt-1 font-tagline text-3xl sm:text-4xl font-bold tracking-tight text-[#141210]">
                {currentUser.name || 'Artisan Collector'}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 text-xs text-[#141210] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#141210]" />
                  <span>{currentUser.email}</span>
                </span>
                {currentUser.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#141210]" />
                    <span>{currentUser.phone}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#141210]" />
                  <span>Member since {currentUser.memberSince || '2026'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Unboxed Horizontal Stat Ledger */}
          <div className="grid grid-cols-3 divide-x divide-[rgba(20,18,16,0.2)] w-full md:w-72 shrink-0 py-1">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="px-4 text-center md:text-right hover:opacity-75 transition cursor-pointer"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#141210]">Orders</p>
              <p className="font-tagline text-2xl font-bold text-[#141210] mt-0.5 tabular-nums">
                {userOrders.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className="px-4 text-center md:text-right hover:opacity-75 transition cursor-pointer"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#141210]">Wishlist</p>
              <p className="font-tagline text-2xl font-bold text-[#141210] mt-0.5 tabular-nums">
                {wishlistedProducts.length}
              </p>
            </button>

            <Link
              href="/#collection"
              className="px-4 text-center md:text-right hover:opacity-75 transition block"
            >
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#141210]">Bag</p>
              <p className="font-tagline text-2xl font-bold text-[#141210] mt-0.5 tabular-nums">
                {cartCount}
              </p>
            </Link>
          </div>
        </section>

        {/* Underline Editorial Navigation Tabs */}
        <nav
          aria-label="Profile sections"
          className="flex items-center gap-6 sm:gap-10 border-b border-[rgba(20,18,16,0.2)] overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`relative py-4 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition cursor-pointer text-[#141210] ${
              activeTab === 'profile' ? 'opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-[#141210]" />
            <span>Delivery Address &amp; Profile</span>
            {activeTab === 'profile' && (
              <motion.span
                layoutId="profile-active-tab-line"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141210]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`relative py-4 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition cursor-pointer text-[#141210] ${
              activeTab === 'orders' ? 'opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Package className="h-3.5 w-3.5 text-[#141210]" />
            <span>Bespoke Orders</span>
            {userOrders.length > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#141210] px-1.5 text-[9px] font-black text-[#F5F0E8]">
                {userOrders.length}
              </span>
            )}
            {activeTab === 'orders' && (
              <motion.span
                layoutId="profile-active-tab-line"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141210]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wishlist')}
            className={`relative py-4 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition cursor-pointer text-[#141210] ${
              activeTab === 'wishlist' ? 'opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Heart className="h-3.5 w-3.5 text-[#141210]" />
            <span>Saved Wishlist</span>
            {wishlistedProducts.length > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[9px] font-black text-white">
                {wishlistedProducts.length}
              </span>
            )}
            {activeTab === 'wishlist' && (
              <motion.span
                layoutId="profile-active-tab-line"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141210]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('concierge')}
            className={`relative py-4 text-xs font-bold tracking-wide inline-flex items-center gap-2 shrink-0 whitespace-nowrap transition cursor-pointer text-[#141210] ${
              activeTab === 'concierge' ? 'opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <Store className="h-3.5 w-3.5 text-[#141210]" />
            <span>Artisan Studio &amp; Concierge</span>
            {activeTab === 'concierge' && (
              <motion.span
                layoutId="profile-active-tab-line"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#141210]"
              />
            )}
          </button>
        </nav>

        {/* Tab 1: Profile & Delivery Address (Open-Canvas Architectural Two-Column) */}
        {activeTab === 'profile' && (
          <section className="pt-9 sm:pt-12 grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Editorial Header & Dispatch Summary with Vertical Divider */}
            <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-6 lg:border-r lg:border-[rgba(20,18,16,0.18)] lg:pr-10">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                  Dispatch Dossier
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <h2 className="font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                    Personal &amp; Delivery Details
                  </h2>
                </div>
                <p className="text-xs font-medium text-[#141210] mt-2 leading-relaxed">
                  Update your primary shipping address for 1-click WhatsApp orders and seamless checkout.
                </p>

                {savedSuccess && (
                  <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 animate-in fade-in">
                    <Check className="h-3.5 w-3.5 text-emerald-800" />
                    <span>Changes saved to your dossier</span>
                  </div>
                )}
              </div>

              {/* Clean Hairline Summary Ledger */}
              <div className="border-t border-[rgba(20,18,16,0.2)] divide-y divide-[rgba(20,18,16,0.14)] text-xs">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#141210] font-semibold">Recipient</span>
                  <span className="font-bold text-[#141210] truncate">
                    {formState.name || currentUser.name || 'Not specified'}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#141210] font-semibold">PIN / Postal</span>
                  <span className="font-bold text-[#141210] tracking-wider">
                    {formState.pincode || '—'}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-[#141210] font-semibold">Destination</span>
                  <span className="font-bold text-[#141210] truncate">
                    {formState.city && formState.state
                      ? `${formState.city}, ${formState.state}`
                      : formState.city || formState.state || 'Awaiting PIN'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Underline Editorial Form (Zero Boxy Borders) */}
            <form onSubmit={handleProfileSave} className="lg:col-span-8 space-y-8">
              <div className="grid gap-8 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g. Aniket Sharma"
                    className="h-11 w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent px-0 text-sm font-semibold text-[#141210] placeholder-[#141210]/45 focus:border-[#141210] outline-none transition"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                    Contact Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formState.phone}
                    onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="h-11 w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent px-0 text-sm font-semibold text-[#141210] placeholder-[#141210]/45 focus:border-[#141210] outline-none transition"
                  />
                </div>
              </div>

              {/* 6-digit PIN code + City + State row */}
              <div className="grid gap-8 sm:grid-cols-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                      PIN Code <span className="opacity-80">(6 Digits)</span>
                    </label>
                    {isLocatingPin && (
                      <span className="text-[10px] font-bold text-[#141210] animate-pulse">
                        Resolving...
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    value={formState.pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder="e.g. 800007"
                    className="h-11 w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent px-0 text-sm font-semibold text-[#141210] placeholder-[#141210]/45 focus:border-[#141210] outline-none transition tracking-wider"
                  />
                  {pinStatus && (
                    <p className="mt-1.5 text-[11px] font-semibold text-[#141210]">{pinStatus}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                    City / Town
                  </label>
                  <input
                    type="text"
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    placeholder="City"
                    className="h-11 w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent px-0 text-sm font-semibold text-[#141210] placeholder-[#141210]/45 focus:border-[#141210] outline-none transition"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                    State / Region
                  </label>
                  <AtelierSelect
                    value={formState.state}
                    onChange={(val) => setFormState({ ...formState, state: val })}
                    options={INDIAN_STATES_AND_UTS}
                    placeholder="Select State"
                    size="md"
                    variant="underline"
                    searchable
                    searchPlaceholder="Search state..."
                    ariaLabel="State or Region"
                    className="w-full"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#141210]">
                  Street Address / House No. / Landmark
                </label>
                <textarea
                  rows={2}
                  value={formState.address}
                  onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                  placeholder="Flat/House No., Street Name, Near Landmark..."
                  className="w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent py-2.5 px-0 text-sm font-semibold text-[#141210] placeholder-[#141210]/45 focus:border-[#141210] outline-none transition resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="btn-primary py-3.5 px-8 text-xs shadow-md font-bold tracking-wide cursor-pointer disabled:opacity-70"
                >
                  <Save className="h-4 w-4" />
                  <span>{isSaving ? 'Saving Changes...' : 'Save Profile & Delivery Address'}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Tab 2: Bespoke Orders (Open Hairline Ledger) */}
        {activeTab === 'orders' && (
          <section className="pt-9 sm:pt-12 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                  Commission Ledger
                </p>
                <h2 className="mt-1 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                  My Bespoke Orders
                </h2>
                <p className="text-xs font-medium text-[#141210] mt-1">
                  Track live status, shipping schedules, and direct WhatsApp concierge updates.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={async () => {
                    if (refreshOrders) {
                      await refreshOrders()
                      showToast({
                        title: 'Orders Synchronized',
                        message: 'Your bespoke order history has been refreshed.',
                        type: 'info',
                      })
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:opacity-75 transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>

                <span className="hidden sm:block h-3.5 w-px bg-[rgba(20,18,16,0.2)]" />

                <Link
                  href="/#collection"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:opacity-75 transition"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Explore Drops</span>
                </Link>
              </div>
            </div>

            {userOrders.length === 0 ? (
              <div className="border-t border-b border-[rgba(20,18,16,0.2)] py-14 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#EFE8DC] text-[#141210]">
                  <Package className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                  No Bespoke Orders Yet
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#141210] max-w-md mx-auto">
                  You haven&apos;t placed any orders yet. Discover our master-crafted resin decors, botanical soy candles, and exotic aquatic drops!
                </p>
                <Link
                  href="/#collection"
                  className="mt-6 btn-primary text-xs py-3 px-8 mx-auto inline-flex"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Explore Masterpieces</span>
                </Link>
              </div>
            ) : (
              <div className="border-t border-b border-[rgba(20,18,16,0.2)] divide-y divide-[rgba(20,18,16,0.16)]">
                {userOrders.map((order: any, idx: number) => (
                  <div key={order.orderId || idx} className="py-7 space-y-5">
                    {/* Order Title Header */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-tagline text-lg sm:text-xl font-bold text-[#141210]">
                            Order #{order.orderId}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#141210]">
                            <Clock className="h-3 w-3" />
                            {order.date}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#141210] mt-1.5 flex flex-wrap items-center gap-3">
                          <span>
                            Live Status:{' '}
                            <strong className="text-emerald-800 font-bold">{order.status}</strong>
                          </span>
                          <span className="h-3 w-px bg-[rgba(20,18,16,0.2)]" />
                          <span
                            className={`text-[11px] font-bold ${
                              order.paymentStatus === 'Paid'
                                ? 'text-emerald-800'
                                : 'text-[#141210]'
                            }`}
                          >
                            {order.paymentStatus === 'Paid' ? 'Paid ✓' : 'Payment Pending'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-lg sm:text-2xl font-tagline font-bold text-[#141210]">
                          {typeof order.total === 'number'
                            ? `₹${order.total.toLocaleString('en-IN')}`
                            : String(order.total || '₹0').startsWith('₹')
                              ? order.total
                              : `₹${order.total}`}
                        </p>
                        <span className="text-[11px] text-[#141210] font-bold">
                          {order.items?.length || 1} Item(s)
                        </span>
                      </div>
                    </div>

                    {/* Open Hairline Items List */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      {order.items?.map((item: any, iIdx: number) => (
                        <div
                          key={iIdx}
                          className="flex items-center gap-3.5 py-2 border-b border-[rgba(20,18,16,0.14)]"
                        >
                          <img
                            src={
                              item.image ||
                              'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052208/atelier_craft_marketplace/ceramic-mug.jpg'
                            }
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-14 w-14 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#141210] truncate">{item.title}</p>
                            <p className="text-[11px] font-medium text-[#141210] mt-0.5">
                              Qty: {item.quantity || 1} •{' '}
                              <strong className="font-bold text-[#141210]">{item.price}</strong>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-[#141210] inline-flex items-center gap-1.5 font-semibold">
                        <Truck className="h-4 w-4 text-[#141210]" />
                        <span>Estimated Delivery: {order.estimatedDelivery || '4-5 Business Days'}</span>
                      </span>

                      <div className="flex flex-wrap items-center gap-4">
                        {order.status !== 'Pending Confirmation' &&
                          order.status !== 'Cancelled' &&
                          order.paymentStatus !== 'Paid' && (
                            <button
                              type="button"
                              onClick={() => setPayOrder(order)}
                              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF78] via-[#ECC872] to-[#D4AF78] border border-[#C69C5D] px-4 py-2 text-xs font-extrabold text-[#141210] hover:brightness-105 transition shadow-sm cursor-pointer"
                            >
                              <span>
                                Pay Now (UPI • ₹
                                {typeof order.total === 'number'
                                  ? order.total.toLocaleString('en-IN')
                                  : order.total}
                                )
                              </span>
                            </button>
                          )}

                        <a
                          href={`https://wa.me/919341297124?text=Hi%20NP%20Atelier%2C%20I%20would%20like%20to%20track%20my%20order%20%23${order.orderId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:opacity-75 underline underline-offset-4 decoration-[#141210]/40 transition"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#141210]" />
                          <span>Track on WhatsApp Concierge</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {Boolean(payOrder) && (
          <UpiPayModal
            isOpen={Boolean(payOrder)}
            onClose={() => setPayOrder(null)}
            order={payOrder}
            upiId={branding?.upiId || ''}
            payeeName={branding?.upiPayeeName || branding?.siteName || 'NP Atelier'}
            adminPhone={branding?.contactPhone || '+91 93412 97124'}
          />
        )}

        {/* Tab 3: Saved Wishlist (Open Hairline Grid) */}
        {activeTab === 'wishlist' && (
          <section className="pt-9 sm:pt-12 space-y-8">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                Curated Collection
              </p>
              <h2 className="mt-1 font-tagline text-2xl sm:text-3xl font-bold text-[#141210]">
                My Saved Wishlist
              </h2>
              <p className="text-xs font-medium text-[#141210] mt-1">
                Exclusive handcrafted creations and rare aquatic drops saved for later.
              </p>
            </div>

            {wishlistedProducts.length === 0 ? (
              <div className="border-t border-b border-[rgba(20,18,16,0.2)] py-14 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#EFE8DC] text-[#141210]">
                  <Heart className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-tagline text-xl sm:text-2xl font-bold text-[#141210]">
                  Wishlist is Empty
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#141210] max-w-md mx-auto">
                  Tap the heart icon on any handcrafted artifact or exotic aquatic drop to save it to your bespoke collection.
                </p>
                <Link
                  href="/#collection"
                  className="mt-6 btn-primary text-xs py-3 px-8 mx-auto inline-flex"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Discover Artisan Works</span>
                </Link>
              </div>
            ) : (
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {wishlistedProducts.map((prod: any) => (
                  <div
                    key={prod.id}
                    className="flex flex-col justify-between border-b border-[rgba(20,18,16,0.2)] pb-5"
                  >
                    <div className="flex gap-4">
                      <img
                        src={prod.image}
                        alt={prod.title}
                        loading="lazy"
                        decoding="async"
                        className="h-20 w-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#141210]">
                          {prod.category}
                        </span>
                        <h4 className="text-sm font-bold text-[#141210] truncate mt-0.5">
                          {prod.title}
                        </h4>
                        <p className="text-base font-tagline font-bold text-[#141210] mt-1">
                          {prod.price}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(prod, 1)
                          showToast?.({
                            title: 'Added to Bag',
                            message: `"${prod.title}" moved to shopping bag.`,
                            type: 'cart',
                          })
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141210] hover:opacity-75 transition cursor-pointer"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        <span>Move to Bag</span>
                      </button>

                      <a
                        href={`https://wa.me/919341297124?text=${encodeURIComponent(
                          `*✦ DIRECT ORDER FROM WISHLIST ✦*\n*Store:* ${branding?.siteName || 'NP Atelier'}\n*Item:* ${prod.title}\n*Price:* ${prod.price}\n\nHi NP Atelier, I would like to order this item directly via WhatsApp!`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF78] text-[#141210] px-4 py-1.5 text-xs font-bold hover:bg-[#E5C18A] transition cursor-pointer"
                      >
                        <MessageCircle className="h-3.5 w-3.5 fill-current" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 4: Artisan Studio & Concierge (Open Hairline Split) */}
        {activeTab === 'concierge' && (
          <section className="pt-9 sm:pt-12">
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[rgba(20,18,16,0.2)] border-t border-b border-[rgba(20,18,16,0.2)]">
              <div className="py-8 md:pr-10 space-y-4">
                <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                  <Store className="h-3.5 w-3.5" />
                  <span>Creator Partnership</span>
                </div>
                <h3 className="font-tagline text-2xl font-bold text-[#141210]">
                  Sell With NP Atelier • Zero Setup Fees
                </h3>
                <p className="text-xs font-medium text-[#141210] leading-relaxed">
                  Are you an independent jewelry artisan, candle crafter, or aquatic breeder? Join our collective to showcase your creations across India with complete shipping and customer service support.
                </p>
                <div className="pt-2">
                  <Link
                    href="/#makers"
                    className="inline-flex items-center gap-2 btn-primary text-xs py-3 px-6 cursor-pointer"
                  >
                    <span>Explore Artisan Collective</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="py-8 md:pl-10 space-y-4">
                <div className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#141210]">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Private Assistance</span>
                </div>
                <h3 className="font-tagline text-2xl font-bold text-[#141210]">
                  Direct WhatsApp Concierge
                </h3>
                <p className="text-xs font-medium text-[#141210] leading-relaxed">
                  Need urgent customization, bulk gifting inquiries, live fish arrival verification, or instant order assistance? Chat directly with our founder &amp; concierge desk.
                </p>
                <div className="pt-2">
                  <a
                    href="https://wa.me/919341297124?text=Hi%20NP%20Atelier%2C%20I%20am%20in%20my%20customer%20profile%20and%20need%20concierge%20support."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[rgba(122,91,50,0.24)] bg-[#D4AF78] px-6 py-3 text-xs font-bold text-[#141210] shadow-md hover:bg-[#E5C18A] transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Open WhatsApp Support (+91 93412 97124)</span>
                  </a>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfileContent />
    </Suspense>
  )
}
