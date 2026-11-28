import type { ReactNode } from 'react'

interface IconProps {
  size?: number
  strokeWidth?: number
  className?: string
  children: ReactNode
}

function Icon({ size = 20, strokeWidth = 1.8, className, children }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  )
}

export function MoonIcon() {
  return (
    <Icon>
      <path d="M17 11.5A7.5 7.5 0 0 1 8.5 3 7 7 0 1 0 17 11.5z" />
    </Icon>
  )
}

export function SunIcon() {
  return (
    <Icon>
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4" />
    </Icon>
  )
}

export function BackspaceIcon() {
  return (
    <Icon size={24}>
      <path d="M8 5h12v14H8l-6-7 6-7zM11 9.5l5 5M16 9.5l-5 5" />
    </Icon>
  )
}

export function KeyboardIcon() {
  return (
    <Icon strokeWidth={1.6}>
      <rect x="2" y="5" width="16" height="10" rx="2.5" />
      <path d="M5.5 8.5h.01M8.5 8.5h.01M11.5 8.5h.01M14.5 8.5h.01M7 11.8h6" />
    </Icon>
  )
}

export function ScissorsIcon() {
  return (
    <Icon strokeWidth={1.6}>
      <circle cx="5" cy="6" r="2.3" />
      <circle cx="5" cy="14" r="2.3" />
      <path d="M6.9 7.4L17 15M6.9 12.6L17 5" />
    </Icon>
  )
}

export function ChevronUpIcon() {
  return (
    <Icon size={16}>
      <path d="M4 10l4-4 4 4" />
    </Icon>
  )
}

export function CloseIcon() {
  return (
    <Icon>
      <path d="M5 5l10 10M15 5L5 15" />
    </Icon>
  )
}

export function AlertIcon() {
  return (
    <Icon size={16} strokeWidth={1.6}>
      <circle cx="8" cy="8" r="6.5" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </Icon>
  )
}

export function SpinnerIcon() {
  return (
    <Icon size={24} strokeWidth={2.2} className="animate-spin motion-reduce:animate-none">
      <path d="M12 3a9 9 0 1 0 9 9" />
    </Icon>
  )
}
