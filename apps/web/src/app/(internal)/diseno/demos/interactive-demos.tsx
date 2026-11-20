'use client'

import { useState } from 'react'
import { Button } from '@/components/ui'

export function LoadingButtonDemo() {
  const [isLoading, setIsLoading] = useState(false)

  return (
    <Button
      isLoading={isLoading}
      onClick={() => {
        setIsLoading(true)
        window.setTimeout(() => {
          setIsLoading(false)
        }, 2000)
      }}
    >
      Guardar cambios
    </Button>
  )
}
