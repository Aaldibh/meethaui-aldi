import { useEffect, useState } from 'react'
import { getMeetings, type MeetingSummary } from '../api/meetings'

const BADGE = {
  queued: ['Antre', 'bg-stone-100 text-stone-700'],
  processing: ['Diproses', 'bg-amber-50 text-amber-800'],
  ready: ['Selesai', 'bg-emerald-50 text-emerald-800'],
  failed: ['Gagal', 'bg-red-50 text-red-700'],
}

function formatDuration(seconds: number | null) {
  if (seconds == null) return '-'
  const total = Math.round(seconds)
  return `${Math.floor(total / 60)} mnt ${total % 60} dtk`
}

export default function MeetingList({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [meetings, setMeetings] = useState<MeetingSummary[] | null>(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    // tunggu 300 ms setelah mengetik, supaya tidak memanggil server tiap huruf
    const timer = window.setTimeout(() => {
      getMeetings(query.trim())
        .then((result) => {
          if (!active) return
          setMeetings(result)
          setError('')
        })
        .catch((err) => {
          if (active) setError(err.message)
        })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query, reload])

  return (
    <section className="min-w-0 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Riwayat rapat</h2>
        <button onClick={() => setReload(reload + 1)} className="link">
          Muat ulang
        </button>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari judul atau isi rapat..."
        aria-label="Cari rapat"
        className="field"
      />

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!meetings && !error && <p>Memuat...</p>}
      {meetings?.length === 0 && (
        <p>
          {query ? 'Tidak ada rapat yang cocok.' : 'Belum ada rapat. Upload rekaman pertamamu.'}
        </p>
      )}

      {meetings && meetings.length > 0 && (
        <ul className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white">
          {meetings.map((meeting) => {
            const [label, color] = BADGE[meeting.status] ?? [meeting.status, 'bg-stone-100']
            return (
              <li key={meeting.id}>
                <button
                  onClick={() => onOpen(meeting.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-stone-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{meeting.title}</span>
                    <span className="block text-xs text-stone-500">
                      {new Date(meeting.created_at).toLocaleDateString('id-ID', {
                        dateStyle: 'medium',
                      })}
                      {' · '}
                      {formatDuration(meeting.duration_sec)}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${color}`}>
                    {label}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
