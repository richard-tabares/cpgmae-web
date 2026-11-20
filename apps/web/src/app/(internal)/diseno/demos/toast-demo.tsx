'use client'

import { Button, useToast } from '@/components/ui'

export function ToastDemo() {
  const { toast } = useToast()

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: 'Cambios guardados',
            description: 'La información se actualizó correctamente.',
            variant: 'success',
          })
        }
      >
        Notificación de éxito
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: 'Revisa el formulario',
            description: 'Hay campos que requieren atención.',
            variant: 'warning',
          })
        }
      >
        Notificación de advertencia
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: 'No se pudo guardar',
            description: 'Inténtalo de nuevo en unos segundos.',
            variant: 'error',
          })
        }
      >
        Notificación de error
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          for (let index = 1; index <= 4; index += 1) {
            toast({
              title: `Notificación ${index}`,
              description: 'Demostración de la cola de notificaciones.',
              variant: 'info',
            })
          }
        }}
      >
        Cuatro en cola
      </Button>
    </div>
  )
}
