export const API_URL = import.meta.env.VITE_API_URL as string

const TOKEN_KEY = 'meetha_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const respon = await fetch(`${API_URL}${path}`, { ...init, headers }).catch(() => {
    throw new Error('Server tidak bisa dihubungi. Periksa koneksi internetmu.')
  })

  if (!respon.ok) {
    //jika token kadaluarsa,hapus sesi dan beri tahu aplikasi
    if (respon.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event('auth:expired'))
    }

    const body = await respon.json().catch(() => null)

    const message = Array.isArray(body?.detail)
      ? body.detail.map((e: { msg: string }) => e.msg).join(', ')
      : typeof body?.detail === 'string'
        ? body.detail
        : `Permintaan gagal (${respon.status})`
    throw new ApiError(respon.status, message)
  }
  return (respon.status === 204 ? undefined : await respon.json()) as T
}

export function fileUrl(url: string) {
  if (/^https?:/.test(url)) return url
  const base = new URL(API_URL)
  // url bisa berupa /speech/api/... atau /api/...
  return url.startsWith(`${base.pathname}/`) ? base.origin + url : API_URL + url
}
