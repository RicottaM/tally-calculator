import { useMutation } from '@tanstack/react-query'

import { calculate, type CalculationRequest } from './client'

export function useCalculate() {
  return useMutation({
    mutationFn: (request: CalculationRequest) => calculate(request),
  })
}
