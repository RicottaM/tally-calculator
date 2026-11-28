import { useState } from 'react'
import type { z } from 'zod'

export function usePersistedState<Schema extends z.ZodType>(
  key: string,
  schema: Schema,
  fallback: z.infer<Schema>,
) {
  const [value, setValue] = useState(() => read(key, schema, fallback))

  function persist(next: z.infer<Schema>) {
    setValue(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      return
    }
  }

  return [value, persist] as const
}

function read<Schema extends z.ZodType>(key: string, schema: Schema, fallback: z.infer<Schema>) {
  try {
    const stored = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'))
    return stored.success ? stored.data : fallback
  } catch {
    return fallback
  }
}
