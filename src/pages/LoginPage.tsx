import { useState, type SubmitEvent } from 'react'
import { login } from '../api/auth'

const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2'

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
        <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
            <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-x1 bg-white p-6 shadow">
                <h1 className="text-2xl font-bold text-indigo-600">Masuk</h1>
                <label className="block text-sm">
                    Username
                    <input name="username" required autoComplete="username" className={input} />
                </label>
                <label className="block text-sm">
                    Password
                    <input name="password" type="password" required autoComplete="current-password" className={input} />
                </label>

                {error && (
                    <p role="alert" className="text-red-600 text-sm">
                        {error}
                    </p>
                )}
                <button disabled={loading} className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium">
                    {loading ? 'Memproses...' : 'Masuk'}
                </button>
            </form>
        </main>
    )
}
