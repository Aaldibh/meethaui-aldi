import {useEffect, useState} from 'react'
import {getMe, logout, type User} from './api/auth'
import {tokenStore, apiError} from './api/client'
import RegisterPage from './pages/RegisterPage'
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

  // Cek Token ke server setelah login/refresh
  useEffect(() => {
    if (status !== 'loading') return
    let active = true
    getMe().then((hasil) => {
      if (!active) return
      setUser(hasil)
      setStatus('ready')
    })
    .catch((err) => {
      setStatus(err instanceof apiError && err.status === 401 ? 'guest' : 'error')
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

  if (status === 'loading') return <p className="text-center text-gray-500">Memuat...</p>

  if (status === 'error') {
    return (
      <main className="p-8"> 
        <p className="text-center text-red-500">Terjadi kesalahan saat memuat data.</p>

        <button onClick={() => setStatus('loading')} className="mt-4 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 font-medium">
          Coba Lagi
        </button>
      </main>
    )
  }

  if (status === 'guest') {
    const masuk = () => setStatus('loading')
    return (
      <>
        {isDaftar ? <RegisterPage onSuccess={masuk} /> : <LoginPage onSuccess={masuk} />}
        <button onClick={() => setIsDaftar(!isDaftar)} className="mt-4 bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 font-medium">
          {isDaftar ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
        </button>
      </>
    )
  }
  
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <span className="text-xl font-bold text-indigo-600">Meetha</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{user?.display_name}</span>
          <button onClick={handleLogout} className="rounded-lg border border-slate-300 px-3 py-1 text-sm">
            Keluar
          </button>
        </div>
      </header>
      <main className="p-6">
        <MeetingsPage />
      </main>
    </div>
  )
}