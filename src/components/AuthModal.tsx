"use client"

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react'
import { useMarketplace } from '../context/MarketplaceContext'
import { useUIModals } from '../context/UIModalContext'
import { lookupPincode } from '../utils/pincodeLookup'
import { saveShippingAddress } from '../utils/addressStorage'
import { lockScroll, unlockScroll } from '../utils/scrollLock'
import { getWorldModalTheme } from '../utils/worldTheme'
import PasswordEyeToggle from './PasswordEyeToggle'

export default function AuthModal() {
  const router = useRouter()
  const { isAuthOpen, setIsAuthOpen, setIsCheckoutOpen, openProfile } = useUIModals()
  const {
    login,
    user,
    logout,
    showToast,
    cartItems,
    triggerGlobalLoader,
    isAquaticTheme,
  } = useMarketplace()
  const wt = getWorldModalTheme(isAquaticTheme)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [registerStep, setRegisterStep] = useState<'form' | 'otp'>('form')
  const [otpCode, setOtpCode] = useState('')
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [credentialsSentEmail, setCredentialsSentEmail] = useState<string | null>(null)
  const [isLocatingPin, setIsLocatingPin] = useState(false)
  const [pinStatus, setPinStatus] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthOpen) {
      setMode('login')
      setRegisterStep('form')
      setOtpCode('')
      setCredentialsSentEmail(null)
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prevOverflow
      }
    }
  }, [isAuthOpen])

  const [formState, setFormState] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    pincode: '',
    city: '',
    state: '',
  })
  const [showPassword, setShowPassword] = useState(false)

  // Always start with clean empty fields whenever AuthModal opens
  useEffect(() => {
    if (!isAuthOpen) return
    setPinStatus(null)
    setShowPassword(false)
    setFormState({
      name: '',
      email: '',
      password: '',
      phone: '',
      address: '',
      pincode: '',
      city: '',
      state: '',
    })
  }, [isAuthOpen])

  // Handle live 6-digit Indian PIN code auto-detection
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
            title: 'Location Detected',
            message: `PIN ${cleanPin} resolved to ${details.city}, ${details.state}.`,
            type: 'info',
          })
        } else {
          setPinStatus('Could not resolve PIN automatically. Enter manually.')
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

  const handleSendOtp = async () => {
    const cleanEmail = (formState.email || '').trim().toLowerCase()
    if (!formState.name.trim() || !cleanEmail.includes('@')) {
      showToast({
        title: 'Details Required',
        message: 'Please enter your full name and valid email address.',
        type: 'error',
      })
      return
    }

    setIsSendingOtp(true)
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formState.name.trim(),
          email: cleanEmail,
          phone: formState.phone.trim(),
          address: formState.address.trim(),
          pincode: formState.pincode.trim(),
          city: formState.city.trim(),
          state: formState.state.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Could not send verification OTP.')
      }

      setRegisterStep('otp')
      setOtpCode('')
      showToast({
        title: 'OTP Sent to Email',
        message: `6-digit verification code sent to ${cleanEmail}.`,
        type: 'success',
      })
    } catch (err: any) {
      showToast({
        title: 'OTP Failed',
        message: err?.message || 'Could not send OTP. Please try again.',
        type: 'error',
      })
    } finally {
      setIsSendingOtp(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isVerifyingOtp) return

    const cleanEmail = (formState.email || '').trim().toLowerCase()
    const cleanOtp = otpCode.replace(/[^0-9]/g, '').trim()
    if (cleanOtp.length !== 6) {
      showToast({
        title: 'Invalid OTP',
        message: 'Please enter the 6-digit OTP sent to your email.',
        type: 'error',
      })
      return
    }

    setIsVerifyingOtp(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
      })
      const data = await res.json()
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'OTP verification failed.')
      }

      if (formState.address || formState.phone || formState.name) {
        saveShippingAddress({
          fullName: formState.name,
          phone: formState.phone,
          email: cleanEmail,
          address: formState.address,
          city: formState.city,
          state: formState.state,
          zip: formState.pincode,
        })
      }

      setRegisterStep('form')
      setOtpCode('')
      setFormState((prev) => ({ ...prev, email: cleanEmail, password: '' }))
      setCredentialsSentEmail(cleanEmail)
      setMode('login')
      showToast({
        title: 'Email Verified & Account Created',
        message: `Login ID & Password sent to ${cleanEmail}. Sign in to continue.`,
        type: 'success',
      })
    } catch (err: any) {
      showToast({
        title: 'Verification Failed',
        message: err?.message || 'Invalid or expired OTP.',
        type: 'error',
      })
    } finally {
      setIsVerifyingOtp(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (mode === 'register') {
      if (registerStep === 'otp') {
        await handleVerifyOtp(e)
      } else {
        await handleSendOtp()
      }
      return
    }

    // Mode: 'login' -> Verify against MongoDB users API first
    if (isSigningIn) return
    const cleanEmail = (formState.email || '').trim().toLowerCase()
    setIsSigningIn(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password: formState.password,
        }),
      })
      const data = await res.json()

      let loginPayload: any = null

      if (res.ok && data?.success && data?.user) {
        loginPayload = data.user
      } else if (res.status === 404) {
        // Graceful fallback for any legacy local-only registration
        let legacyFound = false
        if (typeof window !== 'undefined' && cleanEmail) {
          try {
            const raw = window.localStorage.getItem('ateliernp-registered-users')
            const usersMap = raw ? JSON.parse(raw) : {}
            const registered = usersMap[cleanEmail]
            if (registered) {
              legacyFound = true
              if (registered.password && registered.password !== formState.password) {
                showToast({
                  title: 'Incorrect Password',
                  message: 'Please enter the password you used during registration.',
                  type: 'error',
                })
                return
              }
              loginPayload = { ...formState, ...registered, email: cleanEmail }
            }
          } catch {}
        }
        if (!legacyFound) {
          showToast({
            title: 'Account Not Found',
            message: data?.error || 'Please create an account first.',
            type: 'error',
          })
          return
        }
      } else {
        showToast({
          title: 'Sign In Failed',
          message: data?.error || 'Incorrect email or password.',
          type: 'error',
        })
        return
      }

      setIsAuthOpen(false)
      triggerGlobalLoader({
        mode: 'signin',
        title: 'Authorizing Patron Access',
        subtitle: 'Curated Artisan Marketplace & Living Waters',
        durationMs: 60000,
        onComplete: () => {
          login(loginPayload)
          if (cartItems && cartItems.length > 0) {
            setTimeout(() => {
              setIsCheckoutOpen(true)
            }, 150)
          } else {
            router.push('/')
          }
        },
      })
    } catch {
      showToast({
        title: 'Sign In Error',
        message: 'Could not reach authentication server. Please try again.',
        type: 'error',
      })
    } finally {
      setIsSigningIn(false)
    }
  }

  useEffect(() => {
    if (isAuthOpen) {
      lockScroll()
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setIsAuthOpen(false)
      }
      window.addEventListener('keydown', handleKeyDown)
      return () => {
        unlockScroll()
        window.removeEventListener('keydown', handleKeyDown)
      }
    }
  }, [isAuthOpen, setIsAuthOpen])

  return (
    <AnimatePresence>
      {isAuthOpen ? (
        <motion.div
          key="auth-modal-backdrop"
          className={`fixed inset-0 z-[100] flex items-end sm:items-center justify-center ${wt.backdrop} p-0 sm:p-4 overflow-hidden touch-none`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={() => setIsAuthOpen(false)}
        >
          <motion.div
            key="auth-modal-card"
            className={`relative my-0 sm:my-8 w-full max-w-lg max-h-[92vh] sidebar-scroller rounded-t-[2.2rem] sm:rounded-[2.2rem] ${wt.card} transform-gpu will-change-transform touch-auto overscroll-contain`}
            initial={{ scale: 0.96, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile pull indicator */}
            <div className="pt-3 pb-1 flex justify-center sm:hidden">
              <div className={`w-12 h-1 rounded-full ${wt.pullBar}`} />
            </div>

            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setIsAuthOpen(false)}
              className={`absolute right-5 top-5 z-20 grid h-10 w-10 place-items-center rounded-full shadow-xs transition cursor-pointer ${wt.closeBtn}`}
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className={`${wt.header} p-6 sm:p-8 ${wt.title}`}>
              <span className="section-eyebrow">
                {isAquaticTheme ? 'Acquario Account' : 'Artisan Account'}
              </span>
              <h3 className={`mt-2 font-tagline text-2xl sm:text-3xl font-bold ${wt.title}`}>
                {mode === 'login' ? 'Welcome Back' : 'Join Atelier NP Circle'}
              </h3>
              <p className={`mt-1 text-xs sm:text-sm font-medium ${wt.muted}`}>
                Save bespoke wishlists, auto-fill checkout delivery addresses, and sell handcrafted creations.
              </p>

              {/* Mode Tabs */}
              <div
                className={`mt-5 flex rounded-full border p-1 shadow-xs ${
                  isAquaticTheme
                    ? 'border-sky-300/70 bg-[#EBF6FD]'
                    : 'border-[#6D5738]/25 bg-[#F5F0E8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setRegisterStep('form')
                  }}
                  className={`flex-1 rounded-full py-2 text-xs font-bold transition cursor-pointer ${
                    mode === 'login'
                      ? isAquaticTheme
                        ? 'bg-[#E11D48] text-white font-extrabold shadow-xs'
                        : 'bg-[#D4AF78] text-[#141210] font-extrabold shadow-xs'
                      : isAquaticTheme
                      ? 'text-[#2C5270] hover:text-[#0A2540]'
                      : 'text-[#5C4D3C] hover:text-[#141210]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register')
                    setRegisterStep('form')
                    setCredentialsSentEmail(null)
                  }}
                  className={`flex-1 rounded-full py-2 text-xs font-bold transition cursor-pointer ${
                    mode === 'register'
                      ? isAquaticTheme
                        ? 'bg-[#E11D48] text-white font-extrabold shadow-xs'
                        : 'bg-[#D4AF78] text-[#141210] font-extrabold shadow-xs'
                      : isAquaticTheme
                      ? 'text-[#2C5270] hover:text-[#0A2540]'
                      : 'text-[#5C4D3C] hover:text-[#141210]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8">
              {/* Credentials Sent Confirmation Banner */}
              {mode === 'login' && credentialsSentEmail && (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Email Verified &amp; Credentials Sent!</p>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      Your Login ID &amp; Password have been emailed to <strong>{credentialsSentEmail}</strong>. Enter your password below to sign in.
                    </p>
                  </div>
                </div>
              )}

              {/* Mode: Register Step 2 -> 6-Digit Email OTP Verification */}
              {mode === 'register' && registerStep === 'otp' ? (
                <div className="space-y-4">
                  <div className={`rounded-2xl border p-4 text-center space-y-2 ${isAquaticTheme ? 'border-sky-200 bg-[#F0F7FC]' : 'border-[#6D5738]/20 bg-[#F5F0E8]'}`}>
                    <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                      <Mail className="h-5 w-5" />
                    </div>
                    <h4 className={`font-tagline text-lg font-bold ${wt.title}`}>
                      Verify Your Email Address
                    </h4>
                    <p className={`text-xs ${wt.muted}`}>
                      We sent a 6-digit OTP to <strong className={wt.title}>{formState.email}</strong>. Enter it below to receive your Login ID &amp; Password via email.
                    </p>
                  </div>

                  <div>
                    <label className={`mb-1.5 block text-xs font-bold text-center ${wt.title}`}>
                      Enter 6-Digit Verification OTP
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      autoFocus
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className={`h-13 w-full rounded-xl border px-4 text-center text-xl font-extrabold font-mono tracking-[0.55em] outline-none transition ${wt.input}`}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingOtp || otpCode.length !== 6}
                    className="btn-primary w-full py-3.5 text-xs justify-center font-bold tracking-wide cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {isVerifyingOtp ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Verifying OTP &amp; Sending Password...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        <span>Verify OTP &amp; Create Account</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      disabled={isVerifyingOtp}
                      onClick={() => setRegisterStep('form')}
                      className={`font-bold hover:underline cursor-pointer ${wt.muted}`}
                    >
                      ← Edit Details
                    </button>
                    <button
                      type="button"
                      disabled={isSendingOtp || isVerifyingOtp}
                      onClick={handleSendOtp}
                      className={`font-bold hover:underline cursor-pointer ${wt.accentText}`}
                    >
                      {isSendingOtp ? 'Sending...' : 'Resend OTP'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Mode: Register Fields (Address, PIN code, City, State, Phone) */}
                  {mode === 'register' && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block text-xs font-bold ${wt.title}`}>Full Name</label>
                      <input
                        required
                        value={formState.name}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        placeholder="Enter full name"
                        className={`h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition font-medium ${wt.input}`}
                      />
                    </div>
                    <div>
                      <label className={`mb-1 block text-xs font-bold ${wt.title}`}>
                        Mobile Phone Number
                      </label>
                      <div className="relative">
                        <Phone className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${wt.muted}`} />
                        <input
                          type="tel"
                          required
                          value={formState.phone}
                          onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                          placeholder="+91 98765 43210"
                          className={`h-11 w-full rounded-xl border pl-9 pr-3.5 text-sm outline-none transition font-medium ${wt.input}`}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className={`mb-1 block text-xs font-bold ${wt.title}`}>
                      Street Address & House / Flat No.
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={formState.address}
                      onChange={(e) => setFormState({ ...formState, address: e.target.value })}
                      placeholder="e.g. Flat 402, Lotus Orchid, 12th Main Road, Indiranagar"
                      className={`w-full rounded-xl border p-3 text-xs leading-5 outline-none transition font-medium ${wt.input}`}
                    />
                  </div>

                  {/* PIN Code Field with Live Auto-fill */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={`block text-xs font-bold flex items-center gap-1.5 ${wt.title}`}>
                        <MapPin className={`h-3.5 w-3.5 ${wt.accentText}`} />
                        <span>Postal PIN Code (6 Digits)</span>
                      </label>
                      <span className={`text-[10px] ${wt.muted}`}>
                        Auto-fills State & City
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={formState.pincode}
                        onChange={(e) => handlePincodeChange(e.target.value)}
                        placeholder="e.g. 560038 or 110001"
                        className={`h-11 w-full rounded-xl border px-3.5 pr-28 text-sm font-bold tracking-wider outline-none transition ${wt.input}`}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        {isLocatingPin ? (
                          <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${wt.accentText}`}>
                            <Loader2 className={`h-3.5 w-3.5 animate-spin ${wt.accentText}`} />
                            <span>Locating...</span>
                          </span>
                        ) : formState.pincode.length === 6 && formState.city ? (
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold border rounded-full px-2 py-0.5 ${wt.greenBadge}`}>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {pinStatus && (
                      <p className={`mt-1 text-[11px] font-semibold flex items-center gap-1 ${wt.accentText}`}>
                        <Sparkles className={`h-3 w-3 ${wt.accentText}`} />
                        <span>{pinStatus}</span>
                      </p>
                    )}
                  </div>

                  {/* Auto-filled City & State */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={`mb-1 block text-xs font-bold flex items-center justify-between ${wt.title}`}>
                        <span>City / Capital / District</span>
                        <span className={`text-[10px] font-normal ${wt.muted}`}>(Auto-filled)</span>
                      </label>
                      <div className="relative">
                        <Building2 className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${wt.muted}`} />
                        <input
                          required
                          value={formState.city}
                          onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                          placeholder="e.g. Bengaluru"
                          className={`h-11 w-full rounded-xl border pl-9 pr-3.5 text-sm font-semibold outline-none transition ${wt.input}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`mb-1 block text-xs font-bold flex items-center justify-between ${wt.title}`}>
                        <span>State / Union Territory</span>
                        <span className={`text-[10px] font-normal ${wt.muted}`}>(Auto-filled)</span>
                      </label>
                      <input
                        required
                        value={formState.state}
                        onChange={(e) => setFormState({ ...formState, state: e.target.value })}
                        placeholder="e.g. Karnataka"
                        className={`h-11 w-full rounded-xl border px-3.5 text-sm font-semibold outline-none transition ${wt.input}`}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Common Email Field */}
              <div>
                <label className={`mb-1 block text-xs font-bold ${wt.title}`}>Email Address</label>
                <input
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  placeholder="your.email@example.com"
                  className={`h-11 w-full rounded-xl border px-3.5 text-sm outline-none transition font-medium ${wt.input}`}
                />
              </div>

              {mode === 'login' ? (
                <div>
                  <label className={`mb-1 block text-xs font-bold ${wt.title}`}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formState.password}
                      onChange={(e) => setFormState({ ...formState, password: e.target.value })}
                      placeholder="Enter password sent to your email"
                      className={`h-11 w-full rounded-xl border pl-3.5 pr-11 text-sm outline-none transition font-medium ${wt.input}`}
                    />
                    <PasswordEyeToggle
                      visible={showPassword}
                      onToggle={() => setShowPassword((prev) => !prev)}
                      isAquatic={isAquaticTheme}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2"
                    />
                  </div>
                </div>
              ) : (
                <div className={`rounded-xl border p-3 text-[11px] flex items-start gap-2 ${isAquaticTheme ? 'border-sky-200 bg-[#F0F7FC] text-[#2C5270]' : 'border-[#6D5738]/20 bg-[#F5F0E8] text-[#5C4D3C]'}`}>
                  <KeyRound className={`h-4 w-4 shrink-0 mt-0.5 ${wt.accentText}`} />
                  <span>
                    We&apos;ll send a <strong>6-digit OTP</strong> to verify your email, and then email your <strong>Login ID &amp; Password</strong> directly to your inbox.
                  </span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSendingOtp || isSigningIn}
                  className="btn-primary w-full py-3.5 text-xs justify-center font-bold tracking-wide cursor-pointer inline-flex items-center gap-2 disabled:opacity-70"
                >
                  {isSendingOtp || isSigningIn ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{mode === 'login' ? 'Signing In...' : 'Sending Verification OTP...'}</span>
                    </>
                  ) : (
                    <>
                      {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                      <span>{mode === 'login' ? 'Sign In to Account' : 'Send Verification OTP'}</span>
                    </>
                  )}
                </button>
              </div>
                </>
              )}

              {user && (
                <div className={`border-t pt-3 ${wt.divider}`}>
                  <button
                    type="button"
                    onClick={() => {
                      logout()
                      setIsAuthOpen(false)
                    }}
                    className={`w-full text-center text-xs font-bold hover:underline cursor-pointer ${
                      isAquaticTheme ? 'text-[#E11D48]' : 'text-rose-600'
                    }`}
                  >
                    Log Out of Current Session ({user.name})
                  </button>
                </div>
              )}

              <div className={`border-t pt-3 text-center ${wt.divider}`}>
                <p className={`text-[11px] ${wt.muted}`}>
                  Authorized store operator or staff?{' '}
                  <a
                    href="/admin/login"
                    onClick={() => setIsAuthOpen(false)}
                    className={`font-bold underline transition ${
                      isAquaticTheme
                        ? 'text-emerald-700 hover:text-emerald-900'
                        : 'text-[#7A5B32] hover:text-[#141210]'
                    }`}
                  >
                    Admin Console Login →
                  </a>
                </p>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}