import { useEffect, useRef, useState } from 'react'
import { getMeeting, type MeetingDetail, type Utterance } from '../api/meetings'
import MediaPlayer from './MediaPlayer'
import MeetingProgress from './MeetingProgress'
import SpeakerPanel from './SpeakerPanel'

function formatTime(seconds: number) {
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function MeetingView({ meetingId }: { meetingId: string }) {
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [time, setTime] = useState(0)
  const player = useRef<HTMLVideoElement>(null)

  // diambil saat dibuka, lalu diambil lagi setelah proses selesai
  useEffect(() => {
    let active = true
    getMeeting(meetingId)
      .then((result) => {
        if (!active) return
        setMeeting(result)
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [meetingId, ready])

  if (error) return <p role="alert" className="text-center text-red-600">{error}</p>
  if (!meeting) return <p className="text-center">Memuat...</p>
  if (meeting.status !== 'ready') {
    return <MeetingProgress meetingId={meetingId} onReady={() => setReady(true)} />
  }

  function speakerName(u: Utterance) {
    const speaker = meeting?.speakers.find((s) => s.local_speaker === u.local_speaker)
    return (
      (u.person_id && meeting?.people[u.person_id]?.name) || speaker?.person?.name || u.local_speaker
    )
  }

  function jumpTo(seconds: number) {
    if (!player.current) return
    player.current.currentTime = seconds
    void player.current.play()
  }

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <h2 className="text-2xl font-bold">{meeting.title}</h2>

      <SpeakerPanel meetingId={meetingId} speakers={meeting.speakers} onUpdated={setMeeting} />

      {meeting.media[0] && (
        <div className="sticky top-0 bg-slate-50 py-2">
          <MediaPlayer media={meeting.media[0]} ref={player} onTime={setTime} />
        </div>
      )}

      {meeting.utterances.length === 0 && <p>Transkrip kosong.</p>}
      <ol className="space-y-2">
        {meeting.utterances.map((u) => (
          <li key={u.id}>
            <button
              onClick={() => jumpTo(u.start_sec)}
              className={`w-full rounded-lg p-3 text-left ${
                time >= u.start_sec && time < u.end_sec ? 'bg-indigo-100' : 'bg-white'
              }`}
            >
              <span className="text-sm font-medium text-indigo-600">{speakerName(u)}</span>
              <span className="ml-2 text-xs text-slate-500">{formatTime(u.start_sec)}</span>
              <span className="mt-1 block text-slate-800">{u.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </article>
  )
}