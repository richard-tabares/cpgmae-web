import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { afterEach } from 'vitest'

MotionGlobalConfig.skipAnimations = true

if (typeof window !== 'undefined') {
  const dialogPrototype = window.HTMLDialogElement?.prototype
  if (dialogPrototype !== undefined && typeof dialogPrototype.showModal !== 'function') {
    dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true
    }
    dialogPrototype.close = function close(this: HTMLDialogElement) {
      this.open = false
    }
  }

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) =>
      ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  })
}

afterEach(() => {
  cleanup()
})
