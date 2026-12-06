"use client"

import { useState } from 'react'
import { CheckCircle2, Loader2, Mail, Send, Sparkles } from 'lucide-react'
import { useGsapReveal } from '../hooks/useGsapReveal'
import { useMarketplace } from '../context/MarketplaceContext'

export default function Newsletter() {
  const { containerRef } = useGsapReveal({
    selector: '.gsap-newsletter-card',
    yOffset: 12,
    duration: 0.35,
  })
  const { branding, showToast } = useMarketplace()
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim()
    if (!cleanEmail || isSubmitting) return

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Newsletter Subscriber',
          email: cleanEmail,
          subject: 'NP Atelier Circle Subscription',
          message: `New visitor subscribed to NP Atelier Circle studio updates: ${cleanEmail}`,
        }),
      })
      if (!res.ok) throw new Error('Subscription failed')
      setIsSubscribed(true)
      setEmail('')
      showToast({
        title: 'Welcome to the Circle',
        message: 'Thank you for subscribing to NP Atelier Studio Notes.',
        type: 'success',
      })
    } catch {
      showToast({
        title: 'Could Not Subscribe',
        message: 'Please try again in a moment.',
        type: 'error',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="newsletter" ref={containerRef} className="section-shell py-14 sm:py-20">
      <div className="gsap-newsletter-card relative overflow-hidden rounded-[2.5rem] border border-[#8C6D46]/25 bg-[#FCF9F4] p-8 sm:p-12 lg:p-16 shadow-[0_16px_45px_rgba(72,54,30,0.09)]">
        <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="section-eyebrow">
              <Sparkles className="h-3.5 w-3.5 text-[#8C6838]" /> Artisan Circle
            </span>
            <h2 className="heading-1 mt-3.5 text-[#141210]">
              Join the Soft <span className="italic font-normal text-gold-gradient">Handmade Circle</span>
            </h2>
            <p className="body-lead mt-4 max-w-xl text-[#524436]">
              Get notified of limited batch drops and seasonal handmade releases directly from our studio.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <img
                src={
                  branding?.logoImageUrl ||
                  'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796108780/atelier_craft_marketplace/np-atelier-logo.jpg'
                }
                alt={branding?.siteName || 'NP Atelier'}
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-12 w-12 rounded-xl object-cover border border-[#8C6D46]/25 shadow-sm"
              />
              <p className="text-xs font-semibold text-[#7A5B32]">
                Handcrafted boutique packaging • Dispatched across India
              </p>
            </div>
          </div>

          <div>
            {isSubscribed ? (
              <div className="rounded-3xl border border-[#8C6D46]/25 bg-[#F5F0E8] p-6 shadow-sm text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#FCF9F4] border border-[#8C6D46]/25 text-[#7A5B32]">
                  <CheckCircle2 className="h-6 w-6 text-[#8C6838]" />
                </div>
                <h3 className="mt-3 font-tagline text-2xl font-bold text-[#141210]">You&apos;re on the list!</h3>
                <p className="mt-1 text-xs text-[#5C4D3C]">
                  Thank you for joining. You will receive updates on our latest studio drops.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8C6838]" />
                  <input
                    type="email"
                    required
                    disabled={isSubmitting}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="h-14 w-full rounded-full border border-[#8C6D46]/30 bg-[#F5F0E8] pl-12 pr-5 text-sm text-[#141210] outline-none shadow-xs transition placeholder:text-[#75624C] focus:border-[#B8925A] focus:ring-1 focus:ring-[#D4AF78]/40 font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary h-14 px-8 text-sm font-bold shrink-0 shadow-sm cursor-pointer disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Joining...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Subscribe</span>
                    </>
                  )}
                </button>
              </form>
            )}
            {!isSubscribed && (
              <p className="mt-2.5 text-center text-[11px] text-[#B8AA96] sm:text-left">
                We respect your privacy. Zero spam, unsubscribe anytime.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
