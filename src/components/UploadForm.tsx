import { useState, type SubmitEvent } from 'react'
import { uploadMeeting } from '../api/meetings'

export default function UploadForm({ onUploaded }: { onUploaded: (id: string) => void }) {
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    // kolom opsional yang kosong tidak perlu dikirim
    for (const name of ['title', 'location', 'context_terms']) {
      if (!form.get(name)) form.delete(name)
    }
    setError('')
    setLoading(true)
    try {
      const meeting = await uploadMeeting(form)
      onUploaded(meeting.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah rekaman')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* input menutupi seluruh kotak, jadi bisa diklik maupun diseret */}
      <div className="relative rounded-md border border-dashed border-stone-300 px-4 py-6 text-center focus-within:border-teal-700 hover:bg-stone-50">
        <input
          name="file"
          type="file"
          required
          accept="audio/*,video/*"
          aria-label="File rekaman"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <p className="text-sm font-medium break-all">
          {fileName || 'Pilih atau seret file ke sini'}
        </p>
        <p className="mt-1 text-xs text-stone-500">Audio atau video (mp3, wav, m4a, mp4, webm)</p>
      </div>

      <label className="label">
        Judul <span className="font-normal text-stone-500">(opsional)</span>
        <input name="title" className="field" />
      </label>
      <label className="label">
        Lokasi <span className="font-normal text-stone-500">(opsional)</span>
        <input name="location" placeholder="Ruang rapat / Zoom" className="field" />
      </label>
      <label className="label">
        Bahasa
        <select name="language" defaultValue="Indonesian" className="field">
          <option value="Indonesian">Indonesia</option>
          <option value="English">Inggris</option>
          <option value="auto">Otomatis</option>
        </select>
      </label>
      <label className="label">
        Istilah khusus <span className="font-normal text-stone-500">(pisahkan dengan koma)</span>
        <input name="context_terms" placeholder="RAPBN, OKR" className="field" />
      </label>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <button disabled={loading} className="btn btn-primary w-full">
        {loading ? 'Mengunggah...' : 'Unggah dan proses'}
      </button>
    </form>
  )
}
