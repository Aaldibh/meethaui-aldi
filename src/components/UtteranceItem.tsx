import {useState, type SubmitEvent} from 'react'
import {updateUtterance, type Utterance} from '../api/meetings'

interface Props {
    utterance: Utterance
    speaker: string
    time: string
    active: boolean
    onPlay: () => void
    onSaved: (utterance: Utterance) => void
}

export default function UtteranceItem ({utterance, speaker, time, active, onPlay, onSaved}: Props){
    const [editing, setEditing] = useState(false)
    const [text, setText] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    function startEdit(){
        setText(utterance.text)
        setError('')
        setEditing(true)
    }

    async function handleSubmit (e: SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        if(!text.trim()) return setError('Text tidak boleh kosong')
        setSaving(true)
        setError('')
        try{
            onSaved(await updateUtterance(utterance.id, text.trim()))
            setEditing(false)
        } catch (err){
            setError(err instanceof Error ? err.message : 'Gagal Menyimpan')
        } finally{
            setSaving(false)
        }
    }

    return (
        <li className= {`rounded-lg p-3 ${active ? 'bg-indigo-100' : 'bg-white'}`}>
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-indigo-600">{speaker}</span>
                <button className="text-xs text-slate-500 underline" onClick={onPlay} aria-label={`Putar dari ${time}`}>
                   ▶️ {time}
                </button>

                {!editing && (
                    <button onClick={startEdit} className="ml-auto text-xs text-indigo-600 underline">
                        Edit
                    </button>
                )}
            </div>

            {editing ? (
                <form onSubmit={handleSubmit} className="mt-2">
                    <textarea value={text} 
                    onChange={(e) => setText(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Escape' && setEditing(false)} 
                    rows={3}
                    autoFocus
                    aria-label="Text Kalimat"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"/>

                    <div className="flex gap-2">
                        <button disabled={saving} className="rounded-lg bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
                            {saving ? 'Menyimpan...' : 'Simpan'}
                        </button>

                        <button type="button" onClick={() => setEditing(false)} className="px-3 py-1 text-slate-600">
                            Batal
                        </button>
                    </div>
                </form>
            ) : (
                <p onClick={onPlay} className="mt-1 cursor-pointer text-slate-800">{utterance.text}</p>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </li>
    )
}