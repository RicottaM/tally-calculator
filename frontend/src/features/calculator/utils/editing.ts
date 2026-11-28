import { MAX_DIGITS } from '../consts/limits'
import type { Digit } from '../types/calculator'

export function appendDigit(value: string, digit: Digit) {
  if (value === '0') {
    return digit
  }
  return digitCount(value) >= MAX_DIGITS ? value : `${value}${digit}`
}

export function appendPoint(value: string) {
  return value.includes('.') ? value : `${value}.`
}

export function toggleSign(value: string) {
  if (value === '0' || value === '0.') {
    return value
  }
  return value.startsWith('-') ? value.slice(1) : `-${value}`
}

export function removeLast(value: string) {
  const shorter = value.slice(0, -1)
  return /[1-9.]/.test(shorter) ? shorter : '0'
}

export function withoutTrailingPoint(value: string) {
  return value.endsWith('.') ? value.slice(0, -1) : value
}

function digitCount(value: string) {
  return value.replace(/[-.]/g, '').length
}
