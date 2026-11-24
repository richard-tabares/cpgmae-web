'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Button } from '@/components/ui'
import { signOut } from '@/lib/auth/client'

export function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    try {
      await signOut()
    } catch {
      // La sesión puede haber expirado; de todos modos se abandona el panel.
    } finally {
      router.push('/ingresar')
      router.refresh()
    }
  }

  return (
    <Button
      variant="tertiary"
      onClick={() => void handleLogout()}
      isLoading={loading}
      loadingLabel="Cerrando sesión"
    >
      <LogOut aria-hidden="true" focusable="false" className="size-4" />
      <span>Salir</span>
    </Button>
  )
}
