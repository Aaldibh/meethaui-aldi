export interface JobEvent {
  kind: 'job'
  id: string
  meeting_id: string
  type: 'process' | 'proofread' | 'summarize'
  status: 'queued' | 'waiting' | 'running' | 'done' | 'failed'
  step: 'prepare' | 'identify' | 'transcribe' | null
  progress: number
  message: string | null
  error: string | null
}

export interface MeetingStatusEvent {
  kind: 'meeting_status'
  meeting_id: string
  status: 'processing' | 'ready' | 'failed'
  summary_status: 'none' | 'queued' | 'ready'
  content_version: number
  duration_sec: number | null
}

export type MeetingEvent =
  | JobEvent
  | MeetingStatusEvent
  | { kind: 'connected'; meeting_id: string }
  | { kind: 'ping' }
  | { kind: 'speakers_ready'; meeting_id: string; duration_sec: number; total_chunks: number }
  | { kind: 'utterances_reset' }
  // bentuk pastinya belum terdokumentasi, jadi dibaca dengan hati-hati
  | { kind: 'utterance'; text?: string; utterance?: { text?: string } }
