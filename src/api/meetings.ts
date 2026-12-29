import { api } from './client'

export interface Meeting {
  id: string
  status: 'queued' | 'processing' | 'ready' | 'failed'
}

export const uploadMeeting = (form: FormData) =>
  api<Meeting>('/api/meetings', { method: 'POST', body: form })

export interface Media {
  role: string
  mime: string
  has_video: boolean
  url: string
}

export interface Utterance {
  id: string
  start_sec: number
  end_sec: number
  local_speaker: string
  person_id: string | null
  text: string
}

export interface Speaker {
  local_speaker: string
  talk_seconds: number
  person: { name: string | null } | null
  assignment: string
  candidate: { name: string | null } | null
}

export interface MeetingDetail extends Meeting {
  title: string
  media: Media[]
  utterances: Utterance[]
  people: Record<string, { name: string | null }>
  speakers: Speaker[]
  job: { id: string; type: string; status: string; progress: number; error: string | null } | null
}

export const getMeeting = (id: string) => api<MeetingDetail>(`/api/meetings/${id}`)

export interface MeetingSummary extends Meeting {
  title: string
  source: 'upload' | 'live'
  duration_sec: number | null
  created_at: string
  participants: unknown[]
}

export const getMeetings = (q: string) =>
  api<MeetingSummary[]>(`/api/meetings?${new URLSearchParams(q ? { q } : {})}`)

export const deleteMeeting = (id: string) => api<void>(`/api/meetings/${id}`, { method: 'DELETE' })

// pilih salah satu aksi
export type SpeakerAction =
  { save_name: string } | { confirm: true } | { reject: true } | { ignore: true }

export const updateSpeaker = (meetingId: string, localSpeaker: string, action: SpeakerAction) =>
  api<MeetingDetail>(`/api/meetings/${meetingId}/speakers/${encodeURIComponent(localSpeaker)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(action),
  })

export const proofreadMeeting = (id: string) =>
  api<MeetingDetail>(`/api/meetings/${id}/proofread`, { method: 'POST' })

export interface Job {
  status: 'queued' | 'waiting' | 'running' | 'done' | 'failed'
  progress: number
  message: string | null
  error: string | null
}

export const getJob = (id: string) => api<Job>(`/api/jobs/${id}`)

export const updateUtterance = (id: string, text: string) =>
  api<Utterance>(`/api/utterances/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })

export interface PersonRef {
  id: string
  code: string
  name: string
}

export interface MeetingResume {
  status: 'none' | 'queued' | 'running' | 'ready' | 'failed'
  summary: {
    overview: string
    stale: boolean
    warnings: string[]
    topics: { title: string; body: string; start_sec: number; people: PersonRef[] }[]
    decisions: { text: string; evidence_sec: number | null }[]
    actions: {
      task: string
      pic: PersonRef | null
      pic_text: string | null
      due_text: string | null
      evidence_sec: number | null
    }[]
  } | null
  job: {
    id: string
    status: string
    progress: number
    message: string | null
    error: string | null
  } | null
}

export const getMeetingResume = (id: string) => api<MeetingResume>(`/api/meetings/${id}/summary`)

export const regenerateResume = (id: string) =>
  api<MeetingResume>(`/api/meetings/${id}/summary/regenerate`, { method: 'POST' })
