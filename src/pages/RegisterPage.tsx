import { useState, type SubmitEvent } from 'react'
import { register } from '../api/auth'

export default function DaftarPage({ onSuccess }: { onSuccess: () => void }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setLoading(true)
    try {
      await register({
        username: String(form.get('username')),
        display_name: String(form.get('display_name')),
        password: String(form.get('password')),
        email: String(form.get('email')) || undefined,
      })
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran gagal. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="card space-y-4">
        <h1 className="text-xl font-semibold">Daftar</h1>

        <label className="label">
          Username
          <input
            name="username"
            required
            minLength={3}
            maxLength={64}
            pattern="[A-Za-z0-9._\-]+"
            title="Huruf, angka, titik, _ atau -"
            className="field"
          />
        </label>

        <label className="label">
          Nama
          <input name="display_name" required minLength={3} maxLength={64} className="field" />
        </label>

        <label className="label">
          Kata Sandi
          <input
            name="password"
            type="password"
            required
            minLength={6}
            maxLength={128}
            className="field"
          />
        </label>

        <label className="label">
          Email
          <input name="email" type="email" className="field" />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        <button disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Memproses...' : 'Daftar'}
        </button>
      </form>
    </main>
  )
}
