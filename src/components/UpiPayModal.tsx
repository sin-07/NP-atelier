"use client"

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import QRCode from 'qrcode'
import {
  X,
  Check,
  Copy,
  Smartphone,
  ShieldCheck,
  ExternalLink,
  MessageCircle,
  QrCode,
} from 'lucide-react'
import { buildUpiDeepLink, buildPaymentProofWhatsAppUrl } from '../utils/upiPayment'

export interface UpiPayModalProps {
  isOpen: boolean
  onClose: () => void
  order: {
    orderId: string
    total: number
    customer?: { fullName?: string }
  } | null
  upiId?: string
  payeeName?: string
  adminPhone?: string
}

export default function UpiPayModal({
  isOpen,
  onClose,
  order,
  upiId = '',
  payeeName = 'NP Atelier',
  adminPhone = '+91 93412 97124',
}: UpiPayModalProps) {
  const [mounted, setMounted] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState<string>('')
  const [copiedUpi, setCopiedUpi] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const cleanUpi = upiId.trim()
  const numericAmount = Math.max(1, Number(order?.total) || 0)
  const upiUri =
    order && cleanUpi
      ? buildUpiDeepLink({
          upiId: cleanUpi,
          payeeName: payeeName || 'NP Atelier',
          amount: numericAmount,
          orderId: order.orderId,
        })
      : ''

  useEffect(() => {
    let active = true
    if (!isOpen || !upiUri) {
      setQrDataUrl('')
      return
    }
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#141210', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {
        if (active) setQrDataUrl('')
      })
    return () => {
      active = false
    }
  }, [isOpen, upiUri])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  if (!mounted || !order) return null

  const formattedAmt = `₹${Math.round(numericAmount).toLocaleString('en-IN')}`
  const proofUrl = buildPaymentProofWhatsAppUrl({
    adminPhone,
    orderId: order.orderId,
    amount: numericAmount,
    customerName: order.customer?.fullName,
  })

  const handleCopyUpi = () => {
    if (!cleanUpi || typeof navigator === 'undefined') return
    navigator.clipboard?.writeText(cleanUpi)
    setCopiedUpi(true)
    setTimeout(() => setCopiedUpi(false), 2000)
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="upi-pay-backdrop"
          className="fixed inset-0 z-[320] flex items-center justify-center bg-[#141210]/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            key="upi-pay-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`UPI Payment for Order #${order.orderId}`}
            className="relative w-full max-w-md rounded-[2rem] border border-[#8C6D46]/30 bg-[#FCF9F4] p-5 sm:p-7 shadow-[0_24px_60px_rgba(44,34,20,0.35)] my-auto"
            initial={{ scale: 0.94, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 14 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close payment modal"
              onClick={onClose}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-[#8C6D46]/25 bg-[#EFE8DC] text-[#141210] hover:bg-[#E5DCCD] transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-center space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-500/35 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                0% Fee Instant UPI Payment
              </span>
              <h3 className="font-tagline text-2xl font-bold text-[#141210]">
                Pay {formattedAmt}
              </h3>
              <p className="text-xs text-[#5C4D3C]">
                Order <strong className="text-[#141210]">#{order.orderId}</strong> • {payeeName || 'NP Atelier'}
              </p>
            </div>

            {cleanUpi ? (
              <div className="mt-5 space-y-4">
                {/* Scannable QR Code Card */}
                <div className="mx-auto flex flex-col items-center rounded-2xl border border-[#8C6D46]/25 bg-white p-4 shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR Code for ${formattedAmt}`}
                      className="h-48 w-48 sm:h-52 sm:w-52 rounded-lg"
                    />
                  ) : (
                    <div className="grid h-48 w-48 place-items-center rounded-lg bg-[#F5F0E8] text-[#7A5B32]">
                      <QrCode className="h-10 w-10 animate-pulse" />
                    </div>
                  )}
                  <p className="mt-2 text-[11px] font-semibold text-[#5C4D3C]">
                    Scan with <strong className="text-[#141210]">GPay, PhonePe, Paytm</strong> or any UPI app
                  </p>
                  <p className="text-[10px] text-emerald-700 font-bold">
                    Amount ({formattedAmt}) &amp; Order ID are pre-filled automatically
                  </p>
                </div>

                {/* Copy UPI ID Bar */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#8C6D46]/25 bg-[#F5F0E8] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-[9.5px] font-bold uppercase tracking-wider text-[#7A5B32]">
                      Merchant UPI ID
                    </span>
                    <span className="block truncate font-mono text-xs font-bold text-[#141210]">
                      {cleanUpi}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#8C6D46]/30 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#7A5B32] hover:bg-[#EFE8DC] transition cursor-pointer shrink-0"
                  >
                    {copiedUpi ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 1-Tap Mobile UPI App Button */}
                <a
                  href={upiUri}
                  className="w-full h-11 rounded-full bg-gradient-to-r from-[#D4AF78] via-[#ECC872] to-[#D4AF78] border border-[#C69C5D] text-[#141210] font-bold text-xs sm:text-sm shadow-md hover:brightness-105 transition flex items-center justify-center gap-2"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Open UPI App (GPay / PhonePe / Paytm)</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {/* Share Payment Screenshot on WhatsApp */}
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 border border-emerald-500 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>I&apos;ve Paid — Share Screenshot on WhatsApp</span>
                </a>
              </div>
            ) : (
              <div className="mt-5 space-y-4 text-center rounded-2xl border border-amber-400/40 bg-amber-50/70 p-5">
                <p className="text-xs font-semibold text-[#5C4D3C] leading-relaxed">
                  Merchant UPI ID abhi Admin Settings me set nahi hua hai. Aap direct WhatsApp Concierge par payment details / QR maang sakte hain.
                </p>
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full h-11 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Pay via WhatsApp Concierge</span>
                </a>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
