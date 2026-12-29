import { useState, type SubmitEvent } from 'react'
import {
  updateSpeaker,
  type MeetingDetail,
  type Speaker,
  type SpeakerAction,
} from '../api/meetings'

interface Props {
  meetingId: string
  speakers: Speaker[]
  onUpdated: (meeting: MeetingDetail) => void
}

export default function SpeakerPanel({ meetingId, speakers, onUpdated }: Props) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function send(localSpeaker: string, action: SpeakerAction) {
    setSaving(true)
    setError('')
    try {
      // server membalas detail rapat terbaru, nama di transkrip ikut berubah
      onUpdated(await updateSpeaker(meetingId, localSpeaker, action))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan')
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(e: SubmitEvent<HTMLFormElement>, localSpeaker: string) {
    e.preventDefault()
    const name = String(new FormData(e.currentTarget).get('name')).trim()
    if (name) void send(localSpeaker, { save_name: name })
  }

  return (
    <section className="card">
      <h3 className="font-semibold">Pembicara</h3>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <ul className="mt-3 space-y-4">
        {speakers.map((s) => (
          <li key={s.local_speaker}>
            <form
              onSubmit={(e) => handleSubmit(e, s.local_speaker)}
              className="flex flex-wrap items-center gap-2"
            >
              <span className="w-full text-xs text-stone-500">{s.local_speaker}</span>
              {/* key: isian diperbarui setelah nama berubah */}
              <input
                key={s.person?.name ?? ''}
                name="name"
                defaultValue={s.person?.name ?? ''}
                placeholder="Nama pembicara"
                aria-label={`Nama untuk ${s.local_speaker}`}
                className="field mt-0 w-auto min-w-0 flex-1"
              />
              <button disabled={saving} className="btn">
                Simpan
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => send(s.local_speaker, { ignore: true })}
                className="link text-xs"
              >
                Abaikan
              </button>
            </form>

            {s.assignment === 'suggested' && s.candidate && (
              <p className="mt-1 text-sm">
                Saran: <b>{s.candidate.name}</b>
                <button
                  disabled={saving}
                  onClick={() => send(s.local_speaker, { confirm: true })}
                  className="link ml-3"
                >
                  Terima
                </button>
                <button
                  disabled={saving}
                  onClick={() => send(s.local_speaker, { reject: true })}
                  className="link ml-3 text-red-700"
                >
                  Tolak
                </button>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
