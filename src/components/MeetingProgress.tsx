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
  const done = status === 'ready' || status === 'failed'

  // real-time: persentase progres
  useMeetingSocket(meetingId, (event) => {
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
    <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow">
      <p className="font-bold">{LABEL[status]}</p>
      <div className="mt-3 h-2 overflow-hidden rounded bg-slate-200">
        <div className="h-full bg-indigo-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-slate-600">{percent}%</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  )
}