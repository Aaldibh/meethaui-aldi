import { useEffect, useState } from 'react'
import { getMe, logout, type User } from './api/auth'
import { ApiError, tokenStore } from './api/client'
import DaftarPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import MeetingsPage from './pages/MeetingsPage'

type Status = 'loading' | 'guest' | 'ready' | 'error'

export default function App() {
  const [status, setStatus] = useState<Status>(() => (tokenStore.get() ? 'loading' : 'guest'))
  const [user, setUser] = useState<User | null>(null)
  const [isDaftar, setIsDaftar] = useState(false)

  useEffect(() => {
    const expired = () => {
      setUser(null)
      setStatus('guest')
    }
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [])

  // cek token ke server setelah login atau refresh halaman
  useEffect(() => {
    if (status !== 'loading') return
    let active = true
    getMe()
      .then((result) => {
        if (!active) return
        setUser(result)
        setStatus('ready')
      })
      .catch((err) => {
        if (!active) return
        setStatus(err instanceof ApiError && err.status === 401 ? 'guest' : 'error')
      })
    return () => {
      active = false
    }
  }, [status])

  async function handleLogout() {
    await logout().catch(() => {})
    setUser(null)
    setStatus('guest')
  }

  if (status === 'loading') return <p className="p-8 text-sm text-stone-500">Memuat...</p>

  if (status === 'error') {
    return (
      <main className="p-8">
        <p className="error">Server tidak bisa dihubungi.</p>
        <button onClick={() => setStatus('loading')} className="btn mt-3">
          Coba lagi
        </button>
      </main>
    )
  }

  if (status === 'guest') {
    const masuk = () => setStatus('loading')
    return (
      <div className="mx-auto max-w-sm px-4 py-12">
        <p className="mb-1 text-lg font-semibold">Meetha</p>
        <p className="mb-6 text-sm text-stone-500">Transkrip dan notulen rapat.</p>
        {isDaftar ? <DaftarPage onSuccess={masuk} /> : <LoginPage onSuccess={masuk} />}
        <button onClick={() => setIsDaftar(!isDaftar)} className="link mt-4">
          {isDaftar ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-semibold">Meetha</span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-stone-600">{user?.display_name}</span>
            <button onClick={handleLogout} className="btn">
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <MeetingsPage />
      </main>
    </div>
  )
}
