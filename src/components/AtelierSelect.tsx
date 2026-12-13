"use client"

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, Check, Search } from 'lucide-react'

export interface SelectOption {
  value: string | number
  label: string
  badge?: string
}

export interface AtelierSelectProps {
  value: string | number
  onChange: (value: string) => void
  options: Array<SelectOption | string>
  placeholder?: string
  theme?: 'craft' | 'aquarium' | 'cyan'
  size?: 'xs' | 'sm' | 'md'
  icon?: React.ReactNode
  searchable?: boolean
  searchPlaceholder?: string
  className?: string
  ariaLabel?: string
  disabled?: boolean
  variant?: 'default' | 'underline'
}

const THEME_STYLES = {
  craft: {
    trigger:
      'border-[rgba(122,91,50,0.26)] bg-[#F5F0E8] text-[#141210] hover:border-[#B68D52] focus-visible:border-[#8C6834] focus-visible:ring-2 focus-visible:ring-[#D4AF78]/35',
    chevron: 'text-[#7A5B32]',
    menu: 'border-[#8C6D46]/30 bg-[#FCF9F4] text-[#141210] shadow-[0_18px_40px_rgba(44,34,20,0.18)]',
    searchWrap: 'border-[#8C6D46]/20 bg-[#F5F0E8]',
    searchInput: 'text-[#141210] placeholder-[#5C4D3C]/60',
    optionHover: 'hover:bg-[#EFE8DC] text-[#141210]',
    optionActive: 'bg-[#EFE5D4] text-[#141210] font-bold',
    check: 'text-[#8C6834]',
    badge: 'bg-[#EFE8DC] text-[#7A5B32]',
  },
  aquarium: {
    trigger:
      'border-sky-300/75 bg-[#F4FAFE] text-[#0A2540] hover:border-emerald-500 focus-visible:border-emerald-500 focus-visible:ring-2 focus-visible:ring-sky-400/35',
    chevron: 'text-[#0369A1]',
    menu: 'border-sky-300/75 bg-white text-[#0A2540] shadow-[0_18px_40px_rgba(12,74,110,0.16)]',
    searchWrap: 'border-sky-200 bg-[#F4FAFE]',
    searchInput: 'text-[#0A2540] placeholder-[#5A81A0]/70',
    optionHover: 'hover:bg-sky-50 text-[#0A2540]',
    optionActive: 'bg-gradient-to-r from-[#E0F2FE] to-[#ECFDF5] text-[#0A2540] font-bold',
    check: 'text-emerald-600',
    badge: 'bg-sky-50 text-[#0369A1]',
  },
  cyan: {
    trigger:
      'border-cyan-700/35 bg-[#FCF9F4] text-[#141210] hover:border-cyan-700 focus-visible:border-cyan-700 focus-visible:ring-2 focus-visible:ring-cyan-500/25',
    chevron: 'text-cyan-700',
    menu: 'border-cyan-600/35 bg-[#FCF9F4] text-[#141210] shadow-[0_18px_40px_rgba(12,74,110,0.16)]',
    searchWrap: 'border-cyan-600/20 bg-cyan-50/50',
    searchInput: 'text-[#141210] placeholder-[#5C4D3C]/60',
    optionHover: 'hover:bg-cyan-50 text-[#141210]',
    optionActive: 'bg-cyan-50 text-cyan-900 font-bold',
    check: 'text-cyan-700',
    badge: 'bg-cyan-50 text-cyan-800',
  },
}

const SIZE_STYLES = {
  xs: 'h-8 px-2.5 text-[11px] rounded-xl',
  sm: 'h-10 px-3 text-xs rounded-xl',
  md: 'h-11 px-3.5 text-xs sm:text-sm rounded-xl',
}

export default function AtelierSelect({
  value,
  onChange,
  options,
  placeholder = 'Select option...',
  theme = 'craft',
  size = 'sm',
  icon,
  searchable = false,
  searchPlaceholder = 'Search...',
  className = '',
  ariaLabel,
  disabled = false,
  variant = 'default',
}: AtelierSelectProps) {
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [coords, setCoords] = useState<{
    top: number
    left: number
    width: number
    openUp: boolean
  }>({ top: 0, left: 0, width: 200, openUp: false })

  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  const normalizedOptions: SelectOption[] = useMemo(() => {
    return options.map((opt) =>
      typeof opt === 'string' ? { value: opt, label: opt } : opt
    )
  }, [options])

  const selectedOption = useMemo(() => {
    const strVal = String(value ?? '')
    return normalizedOptions.find((o) => String(o.value) === strVal)
  }, [normalizedOptions, value])

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return normalizedOptions
    return normalizedOptions.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        String(o.value).toLowerCase().includes(q)
    )
  }, [normalizedOptions, query])

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return
    const rect = triggerRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 240 && rect.top > spaceBelow
    const menuWidth = Math.max(rect.width, 180)
    const maxLeft = Math.max(8, window.innerWidth - menuWidth - 8)
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.left, maxLeft),
      width: menuWidth,
      openUp,
    })
  }, [])

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
      return
    }

    updatePosition()

    // GSAP staggered entrance for dropdown options
    const rafId = requestAnimationFrame(() => {
      if (searchable) searchInputRef.current?.focus()
      if (
        menuRef.current &&
        !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      ) {
        const optionEls = menuRef.current.querySelectorAll('[role="option"]')
        if (optionEls.length > 0) {
          gsap.killTweensOf(optionEls)
          gsap.fromTo(
            optionEls,
            { opacity: 0, x: -6, y: coords.openUp ? -4 : 6 },
            {
              opacity: 1,
              x: 0,
              y: 0,
              duration: 0.26,
              stagger: Math.min(0.022, 0.16 / optionEls.length),
              ease: 'power3.out',
              force3D: true,
              clearProps: 'transform,opacity',
            }
          )
        }
      }
    })
    return () => cancelAnimationFrame(rafId)
  }, [isOpen, searchable, updatePosition, coords.openUp])

  useEffect(() => {
    if (!isOpen) return

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return
      }
      setIsOpen(false)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    const handleReposition = () => updatePosition()

    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside, { passive: true })
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', handleReposition, true)
    window.addEventListener('resize', handleReposition)

    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('scroll', handleReposition, true)
      window.removeEventListener('resize', handleReposition)
    }
  }, [isOpen, updatePosition])

  const t = THEME_STYLES[theme]
  const s = SIZE_STYLES[size]
  const displayLabel =
    selectedOption?.label || (String(value || '').trim() ? String(value) : placeholder)
  const isPlaceholder = !selectedOption && !String(value || '').trim()

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-2 outline-none transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          variant === 'underline'
            ? 'h-11 w-full rounded-none border-0 border-b border-[rgba(20,18,16,0.28)] bg-transparent px-0 text-sm font-semibold text-[#141210] shadow-none hover:border-[#141210] focus-visible:border-[#141210]'
            : `border font-bold shadow-xs ${s} ${t.trigger}`
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className={`truncate text-left ${isPlaceholder ? 'opacity-65 font-medium' : ''}`}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            variant === 'underline' ? 'text-[#141210]' : t.chevron
          } ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                role="listbox"
                initial={{ opacity: 0, y: coords.openUp ? 8 : -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUp ? 6 : -6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.openUp ? undefined : coords.top,
                  bottom: coords.openUp && typeof window !== 'undefined'
                    ? window.innerHeight - coords.top
                    : undefined,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 500,
                  transformOrigin: coords.openUp ? 'bottom center' : 'top center',
                }}
                className={`overflow-hidden rounded-2xl border backdrop-blur-md ${t.menu}`}
              >
                {searchable && (
                  <div className={`flex items-center gap-2 border-b px-3 py-2 ${t.searchWrap}`}>
                    <Search className="h-3.5 w-3.5 opacity-60 shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={searchPlaceholder}
                      className={`w-full bg-transparent text-xs font-medium outline-none ${t.searchInput}`}
                    />
                  </div>
                )}

                <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5 sidebar-scroller">
                  {filteredOptions.length === 0 ? (
                    <div className="px-3 py-2.5 text-center text-xs opacity-65">
                      No matching options
                    </div>
                  ) : (
                    filteredOptions.map((opt) => {
                      const isSelected = String(opt.value) === String(value ?? '')
                      return (
                        <button
                          key={String(opt.value)}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onChange(String(opt.value))
                            setIsOpen(false)
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-all duration-150 hover:translate-x-0.5 cursor-pointer ${
                            isSelected ? t.optionActive : `${t.optionHover} font-medium`
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {opt.badge && (
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${t.badge}`}>
                                {opt.badge}
                              </span>
                            )}
                            {isSelected && <Check className={`h-3.5 w-3.5 ${t.check}`} />}
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  )
}
