import { useState, type SubmitEvent } from 'react'
import { updateUtterance, type Utterance } from '../api/meetings'

interface Props {
  utterance: Utterance
  speaker: string
  time: string
  active: boolean
  onPlay: () => void
  onSaved: (utterance: Utterance) => void
}

export default function UtteranceItem({
  utterance,
  speaker,
  time,
  active,
  onPlay,
  onSaved,
}: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function startEdit() {
    setText(utterance.text)
    setError('')
    setEditing(true)
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!text.trim()) return setError('Teks tidak boleh kosong')
    setSaving(true)
    setError('')
    try {
      onSaved(await updateUtterance(utterance.id, text.trim()))
      setEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal Menyimpan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className={`px-4 py-3 ${active ? 'bg-teal-50' : ''}`}>
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold">{speaker}</span>
        <button
          className="link text-xs tabular-nums"
          onClick={onPlay}
          aria-label={`Putar dari ${time}`}
        >
          {time}
        </button>

        {!editing && (
          <button onClick={startEdit} className="link ml-auto text-xs">
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="mt-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setEditing(false)}
            rows={3}
            autoFocus
            aria-label="Teks kalimat"
            className="field"
          />

          <div className="mt-2 flex gap-2">
            <button disabled={saving} className="btn btn-primary">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>

            <button type="button" onClick={() => setEditing(false)} className="btn">
              Batal
            </button>
          </div>
        </form>
      ) : (
        <p onClick={onPlay} className="mt-1 cursor-pointer text-sm leading-relaxed">
          {utterance.text}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </li>
  )
}
