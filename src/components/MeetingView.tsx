//MeetingView

import { useEffect, useRef, useState } from 'react'
import { getMeeting, type MeetingDetail, type Utterance } from '../api/meetings'
import MediaPlayer from './MediaPlayer'
import MeetingProgress from './MeetingProgress'
import ProofreadButton from './ProofreadButton'
import SpeakerPanel from './SpeakerPanel'
import UtteranceItem from './UtteranceItem'
import { SummaryPanel } from './SummaryPanel'
import { MinutesPanel } from './MinutesPanel'

function formatTime(seconds: number) {
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function MeetingView({ meetingId }: { meetingId: string }) {
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [time, setTime] = useState(0)
  const [tab, setTab] = useState<'transkrip' | 'ringkasan' | 'notulen'>('transkrip')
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

  // ganti satu kalimat saja, tanpa memuat ulang seluruh rapat
  function replaceUtterance(updated: Utterance) {
    setMeeting(
      (current) =>
        current && {
          ...current,
          utterances: current.utterances.map((u) => (u.id === updated.id ? updated : u)),
        },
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

      <div className="flex gap-4 border-b border-slate-200">
        {(['transkrip', 'ringkasan', 'notulen'] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
            className={`border-b-2 px-1 py-2 capitalize ${tab === name ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {tab === 'ringkasan' && <SummaryPanel meetingId={meetingId} onSeek={jumpTo} />}
      {tab === 'notulen' && <MinutesPanel meetingId={meetingId} />}

      {/* disembunyikan, bukan dilepas, supaya editan yang belum disimpan tidak hilang */}
      <div hidden={tab !== 'transkrip'} className="space-y-4">
      <ProofreadButton meeting={meeting} onUpdated={setMeeting} />

      {meeting.utterances.length === 0 && <p>Transkrip kosong.</p>}
      <ol className="space-y-2">
        {meeting.utterances.map((u) => (
          <UtteranceItem
            key={u.id}
            utterance={u}
            speaker={speakerName(u)}
            time={formatTime(u.start_sec)}
            active={time >= u.start_sec && time < u.end_sec}
            onPlay={() => jumpTo(u.start_sec)}
            onSaved={replaceUtterance}
          />
        ))}
      </ol>
      </div>
    </article>
  )
}