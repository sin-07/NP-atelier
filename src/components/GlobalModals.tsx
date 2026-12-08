"use client"

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useUIModals } from '../context/UIModalContext'

const ProductQuickViewModal = dynamic(() => import('./ProductQuickViewModal'), { ssr: false })
const CartSidebar = dynamic(() => import('./CartSidebar'), { ssr: false })
const WishlistSidebar = dynamic(() => import('./WishlistSidebar'), { ssr: false })
const CheckoutModal = dynamic(() => import('./CheckoutModal'), { ssr: false })
const QuickSearchModal = dynamic(() => import('./QuickSearchModal'), { ssr: false })
const AuthModal = dynamic(() => import('./AuthModal'), { ssr: false })
const SellCraftModal = dynamic(() => import('./SellCraftModal'), { ssr: false })

export default function GlobalModals() {
  const {
    quickViewProduct,
    isCartOpen,
    isWishlistOpen,
    isCheckoutOpen,
    isQuickSearchOpen,
    isAuthOpen,
    isSellOpen,
  } = useUIModals()

  // Latch each modal open once so heavy modal chunks + portals never load/run until first needed,
  // while preserving smooth Framer Motion exit animations once mounted.
  const [mountedFlags, setMountedFlags] = useState({
    quickView: false,
    cart: false,
    wishlist: false,
    checkout: false,
    quickSearch: false,
    auth: false,
    sell: false,
  })

  useEffect(() => {
    setMountedFlags((prev) => {
      const next = {
        quickView: prev.quickView || Boolean(quickViewProduct),
        cart: prev.cart || isCartOpen,
        wishlist: prev.wishlist || isWishlistOpen,
        checkout: prev.checkout || isCheckoutOpen,
        quickSearch: prev.quickSearch || isQuickSearchOpen,
        auth: prev.auth || isAuthOpen,
        sell: prev.sell || isSellOpen,
      }
      if (
        next.quickView === prev.quickView &&
        next.cart === prev.cart &&
        next.wishlist === prev.wishlist &&
        next.checkout === prev.checkout &&
        next.quickSearch === prev.quickSearch &&
        next.auth === prev.auth &&
        next.sell === prev.sell
      ) {
        return prev
      }
      return next
    })
  }, [
    quickViewProduct,
    isCartOpen,
    isWishlistOpen,
    isCheckoutOpen,
    isQuickSearchOpen,
    isAuthOpen,
    isSellOpen,
  ])

  return (
    <>
      {mountedFlags.quickView && <ProductQuickViewModal />}
      {mountedFlags.cart && <CartSidebar />}
      {mountedFlags.wishlist && <WishlistSidebar />}
      {mountedFlags.checkout && <CheckoutModal />}
      {mountedFlags.quickSearch && <QuickSearchModal />}
      {mountedFlags.auth && <AuthModal />}
      {mountedFlags.sell && <SellCraftModal />}
    </>
  )
}

