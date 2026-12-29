import { useEffect, useState } from 'react'
import { getMeetings, type MeetingSummary } from '../api/meetings'

const BADGE = {
  queued: ['Antre', 'bg-slate-100 text-slate-700'],
  processing: ['Diproses', 'bg-amber-100 text-amber-800'],
  ready: ['Selesai', 'bg-green-100 text-green-800'],
  failed: ['Gagal', 'bg-red-100 text-red-700'],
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
    <section className="mx-auto max-w-lg space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Riwayat rapat</h2>
        <button onClick={() => setReload(reload + 1)} className="text-sm text-indigo-600 underline">
          Muat ulang
        </button>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari judul atau isi rapat..."
        aria-label="Cari rapat"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
      />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!meetings && !error && <p>Memuat...</p>}
      {meetings?.length === 0 && (
        <p>{query ? 'Tidak ada rapat yang cocok.' : 'Belum ada rapat. Upload rekaman pertamamu.'}</p>
      )}

      <ul className="space-y-2">
        {meetings?.map((meeting) => (
          <li key={meeting.id}>
            <button
              onClick={() => onOpen(meeting.id)}
              className="flex w-full items-center justify-between gap-3 rounded-xl bg-white p-4 text-left shadow hover:bg-indigo-50"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium text-slate-900">{meeting.title}</span>
                <span className="block text-sm text-slate-500">
                  {new Date(meeting.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                  {' · '}
                  {formatDuration(meeting.duration_sec)}
                </span>
              </span>
              <span className={`rounded-full px-2 py-1 text-xs ${BADGE[meeting.status][1]}`}>
                {BADGE[meeting.status][0]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}