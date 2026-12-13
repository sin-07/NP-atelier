"use client"

import { motion } from 'framer-motion'

export interface PasswordEyeToggleProps {
  visible: boolean
  onToggle: () => void
  isAquatic?: boolean
  className?: string
}

export default function PasswordEyeToggle({
  visible,
  onToggle,
  isAquatic = false,
  className = '',
}: PasswordEyeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      title={visible ? 'Hide password' : 'Show password'}
      className={`group/eye grid h-8 w-8 place-items-center rounded-lg transition-all duration-200 active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-2 ${
        isAquatic
          ? 'text-[#2C5270] hover:bg-sky-100/80 hover:text-[#0369A1] focus-visible:ring-sky-500'
          : 'text-[#6B5335] hover:bg-[#EFE8DC] hover:text-[#7A5B32] focus-visible:ring-[#B68D52]'
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[18px] w-[18px]"
        aria-hidden="true"
      >
        {/* Outer Almond Eye Contour */}
        <motion.path
          d="M2.5 12C4.6 7.8 8 5.75 12 5.75C16 5.75 19.4 7.8 21.5 12C19.4 16.2 16 18.25 12 18.25C8 18.25 4.6 16.2 2.5 12Z"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{
            scaleY: visible ? 1 : 0.86,
            opacity: visible ? 1 : 0.72,
          }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '12px 12px' }}
        />

        {/* Iris Ring */}
        <motion.circle
          cx="12"
          cy="12"
          r="3.2"
          stroke={visible ? (isAquatic ? '#059669' : '#B68D52') : 'currentColor'}
          strokeWidth={1.75}
          initial={false}
          animate={{
            scale: visible ? 1 : 0.55,
            opacity: visible ? 1 : 0.35,
          }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '12px 12px' }}
        />

        {/* Inner Pupil + Glint when visible */}
        <motion.circle
          cx="12"
          cy="12"
          r="1.35"
          fill={visible ? (isAquatic ? '#0369A1' : '#7A5B32') : 'currentColor'}
          initial={false}
          animate={{
            scale: visible ? 1 : 0,
            opacity: visible ? 1 : 0,
          }}
          transition={{ duration: 0.18 }}
          style={{ transformOrigin: '12px 12px' }}
        />

        {/* Animated Diagonal Slash when password is hidden */}
        <motion.path
          d="M4.5 19.5L19.5 4.5"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          initial={false}
          animate={{
            pathLength: visible ? 0 : 1,
            opacity: visible ? 0 : 1,
          }}
          transition={{ duration: 0.22, ease: 'easeInOut' }}
        />
      </svg>
    </button>
  )
}
