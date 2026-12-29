import { useEffect, useEffectEvent, useState } from 'react'
import { getJob, getMeeting, type Meeting } from '../api/meetings'
import { useMeetingSocket } from '../hooks/useMeetingSocket'

const LABEL = {
  queued: 'Menunggu antrean',
  processing: 'Sedang diproses',
  ready: 'Selesai',
  failed: 'Gagal',
}

interface Props {
  meetingId: string
  onReady: () => void
}

export default function MeetingProgress({ meetingId, onReady }: Props) {
  const [status, setStatus] = useState<Meeting['status']>('queued')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [lines, setLines] = useState<string[]>([])
  const done = status === 'ready' || status === 'failed'

  // real-time: persentase progres
  const connection = useMeetingSocket(meetingId, (event) => {
    if (event.kind === 'utterances_reset') setLines([])
    if (event.kind === 'utterance') {
      const text = event.text ?? event.utterance?.text
      if (text) setLines((current) => [...current, text])
    }
    if (event.kind === 'job' && event.type === 'process') {
      setProgress(event.progress)
      if (event.error) setError(event.error)
    }
    if (event.kind === 'meeting_status') setStatus(event.status)
  })

  // cadangan: cek job tiap 5 detik
  useEffect(() => {
    if (done) return
    let active = true
    let jobId: string | undefined

    async function check() {
      try {
        // job_id didapat dari detail rapat, cukup sekali
        if (!jobId) {
          const meeting = await getMeeting(meetingId)
          if (!active) return
          setStatus(meeting.status)
          jobId = meeting.job?.id
          if (!jobId) return
        }
        const job = await getJob(jobId)
        if (!active) return
        setProgress((current) => Math.max(current, job.progress))
        setError(job.error ?? '')
        if (job.status === 'done') setStatus('ready')
        else if (job.status === 'failed') setStatus('failed')
        else if (job.status !== 'queued') setStatus('processing')
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Gagal mengecek progres')
      }
    }

    void check()
    const timer = window.setInterval(check, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [meetingId, done])

  const handleReady = useEffectEvent(onReady)
  useEffect(() => {
    if (status === 'ready') handleReady()
  }, [status])

  const percent = status === 'ready' ? 100 : Math.round(progress * 100)

  return (
    <div className="card max-w-2xl">
      <p className="font-semibold">{LABEL[status]}</p>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-200"
      >
        <div className="h-full bg-teal-800 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-stone-600">{percent}%</p>
      {!done && (connection === 'reconnecting' || connection === 'closed') && (
        <p role="status" className="text-sm text-amber-700">
          Koneksi real-time terputus. Progres tetap dicek berkala.
        </p>
      )}
      {error && (
        <p role="alert" className="error mt-2">
          {error}
        </p>
      )}
      {lines.length > 0 && (
        <div className="mt-4 max-h-64 space-y-1 overflow-y-auto border-t border-stone-200 pt-3 text-sm">
          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}
    </div>
  )
}
