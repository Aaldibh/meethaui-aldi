import { api, fileUrl, tokenStore } from './client'

export interface MinutesDoc {
  id: string
  format: 'docx' | 'pdf'
  filename: string
  created_at: string
  stale: boolean
  url: string
}

export const getMinutes = (meetingId: string) =>
  api<MinutesDoc[]>(`/api/meetings/${meetingId}/minutes`)

export const createMinutes = (meetingId: string) =>
  api<MinutesDoc[]>(`/api/meetings/${meetingId}/minutes`, { method: 'POST' })

// dibuka di tab baru, jadi token dikirim lewat query (didukung API)
export const previewUrl = (meetingId: string) =>
  fileUrl(
    `/api/meetings/${meetingId}/minutes/preview?${new URLSearchParams({ token: tokenStore.get() ?? '' })}`,
  )
