import { APP_DESCRIPTION, APP_NAME } from '@/lib/app-info'

export default function HomePage() {
  return (
    <main>
      <h1>{APP_NAME}</h1>
      <p>{APP_DESCRIPTION}</p>
    </main>
  )
}
