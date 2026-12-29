import { useEffect, useState } from 'react'
import { getMeeting, proofreadMeeting, type MeetingDetail } from '../api/meetings'

interface Props {
  meeting: MeetingDetail
  onUpdated: (meeting: MeetingDetail) => void
}

export default function ProofreadButton({ meeting, onUpdated }: Props) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  // status diambil dari data server, jadi tetap benar setelah refresh
  const job = meeting.job?.type === 'proofread' ? meeting.job : null
  const running = ['queued', 'waiting', 'running'].includes(job?.status ?? '')

  // selama proses berjalan, cek hasilnya tiap 3 detik
  useEffect(() => {
    if (!running) return
    let active = true
    const timer = window.setInterval(() => {
      getMeeting(meeting.id)
        .then((result) => {
          if (!active) return
          setError('')
          onUpdated(result)
        })
        .catch((err) => {
          if (active) setError(err.message)
        })
    }, 3000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [running, meeting.id, onUpdated])

  async function start() {
    setSending(true)
    setError('')
    try {
      onUpdated(await proofreadMeeting(meeting.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal merapikan transkrip')
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <button onClick={start} disabled={sending || running}
        className="rounded-lg border border-indigo-600 px-3 py-2 text-indigo-600 disabled:opacity-50">
        {sending || running ? 'Merapikan transkrip...' : 'Rapikan transkrip (AI)'}
      </button>
      {job?.status === 'done' && <p className="mt-1 text-sm text-green-700">Transkrip sudah dirapikan.</p>}
      {(error || job?.status === 'failed') && (
        <p role="alert" className="mt-1 text-sm text-red-600">{error || job?.error || 'Perapian gagal'}</p>
      )}
    </div>
  )
}