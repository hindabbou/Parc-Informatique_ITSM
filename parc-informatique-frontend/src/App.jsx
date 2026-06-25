import AppRouter from '@/router/AppRouter'
import { Toaster } from '@/components/ui/toast'

export default function App() {
  return (
    <>
      <AppRouter />
      <Toaster />
    </>
  )
}
