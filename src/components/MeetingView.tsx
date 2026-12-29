import { useEffect, useRef, useState } from 'react'
import { getMeeting, type MeetingDetail, type Utterance } from '../api/meetings'
import MediaPlayer from './MediaPlayer'
import MeetingProgress from './MeetingProgress'
import ProofreadButton from './ProofreadButton'
import SpeakerPanel from './SpeakerPanel'
import UtteranceItem from './UtteranceItem'
import { MinutesPanel } from './MinutesPanel'
import { SummaryPanel } from './SummaryPanel'

function formatTime(seconds: number) {
  const total = Math.floor(seconds)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function MeetingView({ meetingId }: { meetingId: string }) {
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const [search, setSearch] = useState('')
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
  }, [meetingId, version])

  if (error) {
    return (
      <div role="alert">
        <p className="error">{error}</p>
        <button
          className="btn mt-2"
          onClick={() => {
            setError('')
            setVersion((v) => v + 1)
          }}
        >
          Coba lagi
        </button>
      </div>
    )
  }
  if (!meeting) return <p className="text-sm text-stone-500">Memuat...</p>
  if (meeting.status !== 'ready') {
    return <MeetingProgress meetingId={meetingId} onReady={() => setVersion((v) => v + 1)} />
  }

  function speakerName(u: Utterance) {
    const speaker = meeting?.speakers.find((s) => s.local_speaker === u.local_speaker)
    return (
      (u.person_id && meeting?.people[u.person_id]?.name) ||
      speaker?.person?.name ||
      u.local_speaker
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

  const keyword = search.trim().toLowerCase()
  const utterances = meeting.utterances.filter(
    (u) => !keyword || `${speakerName(u)} ${u.text}`.toLowerCase().includes(keyword),
  )

  return (
    <article className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-4">
        <h2 className="text-xl font-semibold break-words">{meeting.title}</h2>

        {meeting.media[0] && (
          <div className="sticky top-0 z-10 bg-stone-50 py-2">
            <MediaPlayer media={meeting.media[0]} ref={player} onTime={setTime} />
          </div>
        )}

        <div className="flex gap-4 border-b border-stone-200">
          {(['transkrip', 'ringkasan', 'notulen'] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
              className={`tab capitalize ${tab === name ? 'tab-active' : ''}`}
            >
              {name}
            </button>
          ))}
        </div>

        {tab === 'ringkasan' && <SummaryPanel meetingId={meetingId} onSeek={jumpTo} />}
        {tab === 'notulen' && <MinutesPanel meetingId={meetingId} />}

        {/* disembunyikan, bukan dilepas, supaya editan yang belum disimpan tidak hilang */}
        <div hidden={tab !== 'transkrip'} className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari di transkrip"
              aria-label="Cari di transkrip"
              className="field mt-0 max-w-xs"
            />
            <ProofreadButton meeting={meeting} onUpdated={setMeeting} />
          </div>

          {meeting.utterances.length === 0 && <p className="text-sm">Transkrip kosong.</p>}
          {keyword && utterances.length === 0 && (
            <p className="text-sm">Tidak ada kalimat yang cocok.</p>
          )}
          <ol className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white empty:hidden">
            {utterances.map((u) => (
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
      </div>

      <SpeakerPanel meetingId={meetingId} speakers={meeting.speakers} onUpdated={setMeeting} />
    </article>
  )
}
