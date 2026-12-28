import {useEffect, useState} from 'react'
import {tokenStore} from './api/client'
import daftarPage from './pages/daftarPage'

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(tokenStore.get()))

  useEffect(() => {
    const logout = () => setLoggedIn(false)
    window.addEventListener('auth:expired', logout)
    return () => window.removeEventListener('auth:expired', logout)
  }, [])

  if (!loggedIn) return <daftarPage onSuccess={() => setLoggedIn(true)} />



  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-3xl font-bold text-indigo-600">Berhasil Masuk</h1>
      <button onClick={() => {
        tokenStore.clear()
        setLoggedIn(false)
      }} className="mt-4 bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 font-medium">
        Keluar
      </button>
    </main>
  )
}