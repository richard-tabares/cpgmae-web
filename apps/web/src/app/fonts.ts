import localFont from 'next/font/local'

export const sourceSans = localFont({
  src: [
    { path: '../assets/fonts/source-sans-3-400.woff2', weight: '400', style: 'normal' },
    { path: '../assets/fonts/source-sans-3-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-source-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
})

export const lato = localFont({
  src: [
    { path: '../assets/fonts/lato-700.woff2', weight: '700', style: 'normal' },
    { path: '../assets/fonts/lato-900.woff2', weight: '900', style: 'normal' },
  ],
  variable: '--font-lato',
  display: 'swap',
  fallback: ['sans-serif'],
})
