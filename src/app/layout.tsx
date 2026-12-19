/* eslint-disable react-refresh/only-export-components */

import type { Metadata, Viewport } from 'next'
import {
  Playfair_Display,
  Plus_Jakarta_Sans,
  Cinzel,
  Cormorant_Garamond,
  Allura,
} from 'next/font/google'
import '../index.css'
import { MotionConfig } from 'framer-motion'
import { MarketplaceProvider } from '../context/MarketplaceContext'
import { UIModalProvider } from '../context/UIModalContext'
import GlobalPageTransitionHandler from '../components/GlobalPageTransitionHandler'
import GlobalModals from '../components/GlobalModals'
import { SITE_URL, SOCIAL_PROFILES } from '../lib/siteUrl'

const playfair = Playfair_Display({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
})

const cinzel = Cinzel({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-display',
})

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-tagline',
})

const allura = Allura({
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
  variable: '--font-script',
})

export const viewport: Viewport = {
  themeColor: '#F5F0E8',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

const LOGO_URL =
  'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796108780/atelier_craft_marketplace/np-atelier-logo.jpg'
const HERO_OG_IMAGE =
  'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052244/atelier_craft_marketplace/resin-art-tray.jpg'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'NP Atelier — Official Website | Handmade Resin Art, Personalized Gifts & Jewelry (Patna, India)',
    template: '%s | NP Atelier',
  },
  description:
    'Welcome to the official NP Atelier website (www.npatelier.in). Handcrafted resin art, personalized gifts, artisan handmade jewelry, pooja decor, soy candles, DIY kits, and Acquario Tropicale exotic aquatics in Bhootnath Road, Patna with pan-India shipping.',
  applicationName: 'NP Atelier',
  authors: [{ name: 'NP Atelier India', url: SITE_URL }],
  creator: 'NP Atelier',
  publisher: 'NP Atelier',
  category: 'Handmade Crafts & Exotic Aquatics Marketplace',
  alternates: {
    canonical: SITE_URL,
    languages: {
      'en-IN': SITE_URL,
    },
  },
  icons: {
    icon: LOGO_URL,
    shortcut: LOGO_URL,
    apple: LOGO_URL,
  },
  keywords: [
    'NP Atelier',
    'NP Atelier website',
    'NP Atelier Patna',
    'npatelier.in',
    'www.npatelier.in',
    'npatelierindia',
    'atelier_np',
    'NP Atelier handmade resin art',
    'NP Atelier personalized gifts',
    'Acquario Tropicale Patna',
    'handmade crafts India',
    'resin art Patna Bihar',
    'artisan jewelry India',
    'pressed flower resin decor',
    'botanical soy candles',
    'pooja decor keepsakes',
    'custom gifts India',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'NP Atelier',
    title: 'NP Atelier — Official Website | Handmade Resin Art, Gifts & Acquario Tropicale',
    description:
      'Shop official NP Atelier handcrafted resin art, personalized gifts, artisan jewelry, soy candles, and Acquario Tropicale live aquatics at www.npatelier.in.',
    images: [
      {
        url: HERO_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'NP Atelier Official Website — Handmade Resin Art & Exotic Aquatics',
      },
      {
        url: LOGO_URL,
        width: 800,
        height: 800,
        alt: 'NP Atelier Official Emblem',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NP Atelier — Official Website | Handmade Crafts & Acquario Tropicale',
    description:
      'Official online store of NP Atelier (Patna, India) — handcrafted resin art, personalized gifts, handmade jewelry & Acquario Tropicale.',
    images: [HERO_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
}

const jsonLdSchemas = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'NP Atelier',
    alternateName: ['NP Atelier India', 'atelier_np', 'npatelierindia', 'Acquario Tropicale'],
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_URL,
    },
    sameAs: [SOCIAL_PROFILES.instagram, SOCIAL_PROFILES.pinterest],
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-93412-97124',
      email: 'npatelierindia@gmail.com',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'NP Atelier',
    alternateName: ['NP', 'NP Atelier India', 'npatelier.in', 'Acquario Tropicale'],
    url: SITE_URL,
    publisher: {
      '@id': `${SITE_URL}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'Store'],
    '@id': `${SITE_URL}/#store`,
    name: 'NP Atelier',
    alternateName: ['NP Atelier Patna', 'npatelierindia', 'Acquario Tropicale'],
    url: SITE_URL,
    logo: LOGO_URL,
    image: HERO_OG_IMAGE,
    description:
      'NP Atelier is an Indian handmade resin art, personalized gifts, artisan jewelry, pooja decor, DIY craft studio and Acquario Tropicale gallery based on Bhootnath Road, Patna with pan-India shipping.',
    email: 'npatelierindia@gmail.com',
    telephone: '+91-93412-97124',
    priceRange: '₹199 - ₹15000',
    sameAs: [SOCIAL_PROFILES.instagram, SOCIAL_PROFILES.pinterest],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Bhootnath Road, Kankarbagh',
      addressLocality: 'Patna',
      addressRegion: 'Bihar',
      postalCode: '800026',
      addressCountry: 'IN',
    },
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
  },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} ${cinzel.variable} ${cormorant.variable} ${allura.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="font-sans antialiased bg-[#F5F0E8] text-[#141210] selection:bg-[#D4AF78]/30 selection:text-[#141210]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchemas) }}
        />
        <MotionConfig reducedMotion="user">
          <UIModalProvider>
            <MarketplaceProvider>
              <GlobalPageTransitionHandler />
              <GlobalModals />
              {children}
            </MarketplaceProvider>
          </UIModalProvider>
        </MotionConfig>
      </body>
    </html>
  )
}
