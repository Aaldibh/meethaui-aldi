import { useState, type SubmitEvent } from 'react'
import { login } from '../api/auth'

export default function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError('')
    setLoading(true)
    try {
      await login(String(form.get('username')), String(form.get('password')))
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main>
      <form onSubmit={handleSubmit} className="card space-y-4">
        <h1 className="text-xl font-semibold">Masuk</h1>
        <label className="label">
          Username
          <input name="username" required autoComplete="username" className="field" />
        </label>
        <label className="label">
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="field"
          />
        </label>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </form>
    </main>
  )
}
