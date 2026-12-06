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
import { MarketplaceProvider } from '../context/MarketplaceContext'
import { UIModalProvider } from '../context/UIModalContext'
import GlobalPageTransitionHandler from '../components/GlobalPageTransitionHandler'
import GlobalModals from '../components/GlobalModals'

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

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : 'https://npatelier.in')
const LOGO_URL =
  'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796108780/atelier_craft_marketplace/np-atelier-logo.jpg'
const HERO_OG_IMAGE =
  'https://res.cloudinary.com/dxli2mlbq/image/upload/v1796052244/atelier_craft_marketplace/resin-art-tray.jpg'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'NP Atelier | Official Luxury Handmade Crafts & Exotic Aquatics (NP)',
    template: '%s | NP Atelier',
  },
  description:
    'NP Atelier (NP) is India’s official luxury artisan craft studio & Acquario Tropicale marketplace. Shop handmade jewelry, botanical resin art, soy candles, DIY craft kits, alongside live freshwater fish, rimless nature aquariums, and aquascaping plants.',
  applicationName: 'NP Atelier',
  authors: [{ name: 'NP Atelier India', url: SITE_URL }],
  creator: 'NP Atelier',
  publisher: 'NP Atelier',
  category: 'Handmade Crafts & Exotic Aquatics Marketplace',
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: LOGO_URL,
    shortcut: LOGO_URL,
    apple: LOGO_URL,
  },
  keywords: [
    'NP',
    'NP Atelier',
    'NP Atelier India',
    'Atelier NP',
    'npatelier',
    'npatelier.in',
    'NP Crafts',
    'Acquario Tropicale',
    'NP Atelier handmade crafts',
    'handmade crafts India',
    'artisan jewelry India',
    'pressed flower resin decor',
    'botanical soy candles',
    'custom gifts India',
    'live freshwater fish India',
    'rimless aquariums',
    'aquascaping plants',
    'exotic fish marketplace India',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'NP Atelier',
    title: 'NP Atelier | Luxury Handmade Crafts & Exotic Aquatics (NP)',
    description:
      'Shop authentic handmade jewelry, resin art, soy candles, and Acquario Tropicale exotic fish & rimless aquariums directly from NP Atelier India.',
    images: [
      {
        url: HERO_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'NP Atelier — Luxury Handmade Crafts & Exotic Aquatics',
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
    title: 'NP Atelier | Official Handmade Crafts & Exotic Aquatics',
    description:
      'Discover NP Atelier (NP) — luxury handmade jewelry, botanical resin decor, soy candles & Acquario Tropicale live aquatics in India.',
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
    '@type': 'WebSite',
    name: 'NP Atelier',
    alternateName: ['NP', 'NP Atelier India', 'Atelier NP', 'Acquario Tropicale'],
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: 'NP Atelier',
    alternateName: ['NP', 'NP Atelier India', 'Acquario Tropicale'],
    url: SITE_URL,
    logo: LOGO_URL,
    image: HERO_OG_IMAGE,
    description:
      'NP Atelier is an official Indian artisan crafts studio and Acquario Tropicale aquatic gallery offering handmade jewelry, resin decor, soy candles, live tropical fish, and rimless aquariums.',
    email: 'npatelierindia@gmail.com',
    telephone: '+91-93412-97124',
    priceRange: '₹199 - ₹15000',
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+91-93412-97124',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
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
        <UIModalProvider>
          <MarketplaceProvider>
            <GlobalPageTransitionHandler />
            <GlobalModals />
            {children}
          </MarketplaceProvider>
        </UIModalProvider>
      </body>
    </html>
  )
}
