import { useState, type SubmitEvent } from 'react'
import { uploadMeeting } from '../api/meetings'

const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2'

export default function UploadForm ({onUploaded}: {onUploaded: (id: string) => void}) {
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        const form = new FormData(e.currentTarget)

        for (const name of ['title', 'location', 'context_terms']){
            if (!form.get(name)) form.delete(name)
        }
        setError('')
        setLoading(true)
        try {
            const meeting = await uploadMeeting(form)
            onUploaded(meeting.id)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Gagal mengunggah rekaman. Silakan coba lagi.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="mx-auto max-w-lg space-y-4 rounded-xl bg-white p-6 shadow">
      <h2 className="text-lg font-bold">Upload rekaman rapat</h2>

      <label className="block text-sm">
        File audio atau video
        <input name="file" type="file" required accept="audio/*,video/*" className={input} />
      </label>
      <label className="block text-sm">
        Judul (opsional)
        <input name="title" className={input} />
      </label>
      <label className="block text-sm">
        Lokasi (opsional)
        <input name="location" placeholder="Zoom" className={input} />
      </label>
      <label className="block text-sm">
        Bahasa
        <select name="language" defaultValue="Indonesian" className={input}>
          <option value="Indonesian">Indonesia</option>
          <option value="English">Inggris</option>
          <option value="auto">Otomatis</option>
        </select>
      </label>
      <label className="block text-sm">
        Istilah khusus (opsional, pisahkan dengan koma)
        <input name="context_terms" placeholder="RAPBN, OKR" className={input} />
      </label>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      <button disabled={loading}
        className="w-full rounded-lg bg-indigo-600 py-2 font-medium text-white disabled:opacity-50">
        {loading ? 'Mengunggah...' : 'Upload'}
      </button>
    </form>
    )
}