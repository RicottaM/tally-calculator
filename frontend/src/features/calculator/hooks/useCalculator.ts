import { useState } from 'react'

import { isInlineFailure } from '@/api/errors/failureHandling'
import { useCalculate } from '@/api/mutations/useCalculate'

import type { CalculationOutcome, CalculatorAction } from '../types/calculator'
import { calculatorReducer, initialState } from '../utils/calculatorReducer'
import { formatRequest } from '../utils/formatExpression'

interface CalculatorOptions {
  onOutcome: (outcome: CalculationOutcome) => void
}

export type CalculatorController = ReturnType<typeof useCalculator>

export function useCalculator({ onOutcome }: CalculatorOptions) {
  const [state, setState] = useState(initialState)
  const { mutate, isPending } = useCalculate()

  function receive(action: CalculatorAction) {
    setState((current) => calculatorReducer(current, action))
  }

  function press(action: CalculatorAction) {
    if (isPending) {
      return state
    }
    const next = calculatorReducer(state, action)
    setState(next)
    if (next.evaluation && next.evaluation !== state.evaluation) {
      const { request } = next.evaluation
      const expression = formatRequest(request)
      mutate(request, {
        onSuccess: (result) => {
          receive({ type: 'resolved', result })
          onOutcome({ expression, result })
        },
        onError: ({ code }) => {
          if (isInlineFailure(code)) {
            receive({ type: 'rejected', code })
            onOutcome({ expression, error: code })
          }
        },
      })
    }
    return next
  }

  return { state, press, isPending }
}
