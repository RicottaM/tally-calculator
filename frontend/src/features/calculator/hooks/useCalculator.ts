import { useEffect, useReducer } from 'react'

import { isInlineFailure } from '@/api/errors/failureHandling'
import { useCalculate } from '@/api/mutations/useCalculate'

import type { CalculatorAction } from '../types/calculator'
import { calculatorReducer, initialState } from '../utils/calculatorReducer'

export function useCalculator() {
  const [state, dispatch] = useReducer(calculatorReducer, initialState)
  const { mutate, isPending } = useCalculate()
  const { evaluation } = state

  useEffect(() => {
    if (evaluation) {
      mutate(evaluation.request, {
        onSuccess: (result) => {
          dispatch({ type: 'resolved', result })
        },
        onError: ({ code }) => {
          if (isInlineFailure(code)) {
            dispatch({ type: 'rejected', code })
          }
        },
      })
    }
  }, [evaluation, mutate])

  function press(action: CalculatorAction) {
    if (!isPending) {
      dispatch(action)
    }
  }

  return { state, press, isPending }
}
