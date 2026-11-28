import { useState } from 'react'

import { isInlineFailure } from '@/api/errors/failureHandling'
import { useCalculate } from '@/api/mutations/useCalculate'

import type { CalculatorAction } from '../types/calculator'
import { calculatorReducer, initialState } from '../utils/calculatorReducer'

export function useCalculator() {
  const [state, setState] = useState(initialState)
  const { mutate, isPending } = useCalculate()

  function receive(action: CalculatorAction) {
    setState((current) => calculatorReducer(current, action))
  }

  function press(action: CalculatorAction) {
    if (isPending) {
      return
    }
    const next = calculatorReducer(state, action)
    setState(next)
    if (next.evaluation && next.evaluation !== state.evaluation) {
      mutate(next.evaluation.request, {
        onSuccess: (result) => {
          receive({ type: 'resolved', result })
        },
        onError: ({ code }) => {
          if (isInlineFailure(code)) {
            receive({ type: 'rejected', code })
          }
        },
      })
    }
  }

  return { state, press, isPending }
}
