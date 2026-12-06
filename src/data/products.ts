export interface AquaticSpecs {
  careLevel?: 'Easy' | 'Moderate' | 'Expert'
  temperament?: 'Peaceful' | 'Semi-Aggressive' | 'Aggressive'
  waterType?: 'Freshwater' | 'Saltwater / Marine' | 'Brackish'
  tankSize?: string
  diet?: string
  dimensions?: string
  warranty?: string
  liveArrivalGuarantee?: boolean
  flowRate?: string
  power?: string
}

export interface Product {
  id: number | string
  _id?: string
  title: string
  price: string
  department?: 'crafts' | 'aquarium'
  category: string
  subCategory?: string
  image: string
  images?: string[]
  badges?: string[]
  description?: string
  stock?: number
  palette?: string
  personalization?: string
  rating?: number
  reviews?: number
  reviewsCount?: number
  isBestSeller?: boolean
  isLimitedDrop?: boolean
  isUserCreated?: boolean
  artisanName?: string
  aquaticSpecs?: AquaticSpecs
}

export interface CategoryGroup {
  title: string
  badge: string
  description: string
  accent: string
  image: string
}

export const craftCategories: string[] = [
  'Handmade Jewelry',
  'DIY Home Decor & Crafts',
  'Beauty DIY Products',
  'Cute Handmade Accessories',
]

export const aquariumCategories: string[] = [
  'Live Freshwater Fish',
  'Marine & Saltwater Fish',
  'Aquariums & Nano Tanks',
  'Filtration, Pumps & Equipment',
  'Aquarium Lighting & CO2',
  'Live Aquatic Plants & Aquascaping',
  'Fish Food, Care & Supplements',
]

export const categories: string[] = [...craftCategories, ...aquariumCategories]
