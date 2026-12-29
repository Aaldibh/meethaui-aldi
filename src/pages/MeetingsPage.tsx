import { useEffect, useRef, useState } from 'react'
import { deleteMeeting } from '../api/meetings'
import LiveRecorder from '../components/LiveRecorder'
import MeetingList from '../components/MeetingList'
import MeetingView from '../components/MeetingView'
import UploadForm from '../components/UploadForm'

export default function MeetingsPage() {
  // id rapat disimpan di URL (#id) supaya tidak hilang saat refresh
  const [meetingId, setMeetingId] = useState(() => window.location.hash.slice(1))
  const [source, setSource] = useState<'upload' | 'live'>('upload')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const recording = useRef(false)

  // tombol back/forward browser ikut mengganti halaman
  useEffect(() => {
    const sync = () => setMeetingId(window.location.hash.slice(1))
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  function open(id: string) {
    if (
      recording.current &&
      !window.confirm('Rekaman belum dikirim dan akan hilang. Tetap pindah?')
    )
      return
    recording.current = false
    window.history.pushState(null, '', id ? `#${id}` : window.location.pathname)
    setError('')
    setMeetingId(id)
  }

  async function handleDelete() {
    if (!window.confirm('Hapus rapat ini beserta transkrip dan rekamannya? Tidak bisa dibatalkan.'))
      return
    setDeleting(true)
    try {
      await deleteMeeting(meetingId)
      open('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus rapat')
    } finally {
      setDeleting(false)
    }
  }

  if (meetingId) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => open('')} className="link">
            ← Semua rapat
          </button>
          <button onClick={handleDelete} disabled={deleting} className="btn btn-danger">
            {deleting ? 'Menghapus...' : 'Hapus rapat'}
          </button>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <MeetingView key={meetingId} meetingId={meetingId} />
      </div>
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
      <section className="card">
        <h2 className="font-semibold">Rapat baru</h2>
        <div className="mt-3 mb-4 flex gap-4 border-b border-stone-200">
          {(['upload', 'live'] as const).map((name) => (
            <button
              key={name}
              aria-pressed={source === name}
              onClick={() => setSource(name)}
              className={`tab ${source === name ? 'tab-active' : ''}`}
            >
              {name === 'upload' ? 'Unggah file' : 'Rekam langsung'}
            </button>
          ))}
        </div>
        {/* keduanya tetap terpasang, supaya rekaman tidak terputus saat pindah tab */}
        <div hidden={source !== 'upload'}>
          <UploadForm onUploaded={open} />
        </div>
        <div hidden={source !== 'live'}>
          <LiveRecorder
            onBusyChange={(busy) => {
              recording.current = busy
            }}
            onUploaded={(id) => {
              recording.current = false
              open(id)
            }}
          />
        </div>
      </section>
      <MeetingList onOpen={open} />
    </div>
  )
}
