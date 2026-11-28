import { useEffect, useState } from 'react'
import type { z } from 'zod'

export function usePersistedState<Schema extends z.ZodType>(
  key: string,
  schema: Schema,
  fallback: z.infer<Schema>,
) {
  const [value, setValue] = useState(() => read(key, schema, fallback))

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      return
    }
  }, [key, value])

  return [value, setValue] as const
}

function read<Schema extends z.ZodType>(key: string, schema: Schema, fallback: z.infer<Schema>) {
  try {
    const stored = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    return stored.success ? stored.data : fallback
  } catch {
    return fallback
  }
}
