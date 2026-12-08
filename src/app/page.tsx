import HomePage from '../components/HomePage'
import { getProducts } from '../lib/serverDb'
import { SITE_URL } from '../lib/siteUrl'
import type { Product } from '../data/products'

export const revalidate = 60

const FAQ_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What does NP Atelier sell on www.npatelier.in?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'NP Atelier is an official Indian artisan craft studio based on Bhootnath Road, Patna offering handmade resin art, personalized gifts, handmade jewelry, pooja decor, keepsakes, DIY craft kits, scented soy candles, and Acquario Tropicale exotic aquatics with pan-India shipping.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where is NP Atelier located and do they ship across India?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'NP Atelier is listed on Bhootnath Road, Kankarbagh, Patna, Bihar and ships handcrafted creations and gift keepsakes nationwide across India.',
      },
    },
    {
      '@type': 'Question',
      name: 'How long do custom resin art and personalized gift orders take?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Most bespoke craft orders such as pressed flower resin trays, monogrammed keepsakes, and personalized gifts take 3 to 5 business days to handcraft and cure, followed by 3-4 business days for pan-India courier delivery.',
      },
    },
  ],
}

export default async function Page() {
  let initialProducts: Product[] = []
  try {
    const dbProducts = await getProducts()
    if (Array.isArray(dbProducts)) {
      initialProducts = dbProducts.map((p: any) => ({
        id: p.id,
        title: String(p.title || ''),
        price: String(p.price || ''),
        originalPrice: p.originalPrice,
        category: String(p.category || ''),
        department: p.department,
        image: String(p.image || ''),
        images: Array.isArray(p.images) ? p.images : undefined,
        description: String(p.description || ''),
        materials: p.materials,
        badges: Array.isArray(p.badges) ? p.badges : undefined,
        rating: p.rating,
        reviews: p.reviews,
        stock: p.stock,
        isComingSoon: p.isComingSoon,
        aquaticSpecs: p.aquaticSpecs,
      }))
    }
  } catch {
    initialProducts = []
  }

  const craftJsonLdProducts = initialProducts
    .filter((p) => p.department !== 'aquarium')
    .slice(0, 12)
    .map((p, idx) => {
      const numericPrice = Number.parseFloat(String(p.price || '0').replace(/[^0-9.]/g, '')) || 499
      return {
        '@type': 'ListItem',
        position: idx + 1,
        item: {
          '@type': 'Product',
          name: p.title,
          description: p.description || `${p.title} handcrafted by NP Atelier`,
          image: p.image,
          category: p.category,
          brand: { '@type': 'Brand', name: 'NP Atelier' },
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/#collection`,
            priceCurrency: 'INR',
            price: numericPrice,
            availability: p.stock && p.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/InStock',
          },
        },
      }
    })

  const itemListSchema =
    craftJsonLdProducts.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'NP Atelier Official Handmade Crafts & Personalized Gifts Collection',
          url: `${SITE_URL}/#collection`,
          itemListElement: craftJsonLdProducts,
        }
      : null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSON_LD) }}
      />
      {itemListSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
        />
      )}
      <HomePage initialProducts={initialProducts} />
    </>
  )
}
