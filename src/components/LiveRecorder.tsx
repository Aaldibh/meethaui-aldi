/* Mengambil audio dari mikrofon dan mengirim file setelah perekaman dihentikan. */
import { useEffect, useRef, useState } from 'react'
import { uploadMeeting } from '../api/meetings'

interface Props {
  onUploaded: (id: string) => void
}

// Browser merekam audio terlebih dahulu. Setelah tombol selesai ditekan,
// hasil rekaman dikirim ke endpoint upload yang sama dengan file biasa.
export default function LiveRecorder({ onUploaded }: Props) {
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stream = useRef<MediaStream | null>(null)
  const startedAt = useRef(0)
  const [state, setState] = useState<'idle' | 'recording' | 'uploading'>('idle')
  const [seconds, setSeconds] = useState(0)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (state !== 'recording') return
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt.current) / 1000))
    }, 500)
    return () => window.clearInterval(timer)
  }, [state])

  useEffect(() => () => {
    stream.current?.getTracks().forEach((track) => track.stop())
  }, [])

  const timeLabel = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  async function startRecording() {
    setError('')
    setSeconds(0)
    try {
      // Izin mikrofon hanya diminta setelah pengguna menekan tombol rekam.
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.current = mediaStream
      chunks.current = []
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : ''
      const instance = new MediaRecorder(mediaStream, preferredMime ? { mimeType: preferredMime } : undefined)
      recorder.current = instance
      instance.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.current.push(event.data)
      }
      instance.onstop = async () => {
        const blob = new Blob(chunks.current, { type: instance.mimeType || 'audio/webm' })
        const extension = blob.type.includes('mp4') ? 'm4a' : 'webm'
        const form = new FormData()
        form.append('file', blob, `rekaman-rapat.${extension}`)
        if (title.trim()) form.append('title', title.trim())
        form.append('language', 'Indonesian')
        setState('uploading')
        try {
          const meeting = await uploadMeeting(form)
          onUploaded(meeting.id)
        } catch (uploadError) {
          setError(uploadError instanceof Error ? uploadError.message : 'Rekaman gagal diunggah.')
          setState('idle')
        } finally {
          mediaStream.getTracks().forEach((track) => track.stop())
          stream.current = null
        }
      }
      startedAt.current = Date.now()
      instance.start(1000)
      setState('recording')
    } catch (permissionError) {
      setError(permissionError instanceof Error ? permissionError.message : 'Mikrofon tidak dapat diakses.')
    }
  }

  function stopRecording() {
    if (recorder.current?.state === 'recording') {
      recorder.current.stop()
      setState('uploading')
    }
  }

  return (
    <div>
      <label className="field-label" htmlFor="live-title">Judul rapat <span className="muted-text">(opsional)</span></label>
      <input id="live-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Contoh: Diskusi produk mingguan" disabled={state !== 'idle'} />
      <div className="panel" style={{ marginTop: 18, padding: 18, background: '#fafbf8' }}>
        <div className="recorder-status">
          {state === 'recording' && <span className="recording-dot" />}
          {state === 'recording' ? 'Perekaman sedang berlangsung' : state === 'uploading' ? 'Mengunggah rekaman' : 'Mikrofon siap digunakan'}
        </div>
        <div className="recording-time">{timeLabel}</div>
        {state === 'idle' ? (
          <button type="button" className="primary-button" onClick={startRecording}>Mulai merekam</button>
        ) : state === 'recording' ? (
          <button type="button" className="primary-button" style={{ background: '#a9473f', borderColor: '#a9473f' }} onClick={stopRecording}>Selesai & proses rekaman</button>
        ) : (
          <button type="button" className="secondary-button" disabled>Menyiapkan file…</button>
        )}
      </div>
      <p className="muted-text" style={{ marginTop: 12, lineHeight: 1.6 }}>
        Pastikan mikrofon diizinkan oleh browser. Rekaman akan dikirim dan diproses setelah kamu menekan tombol selesai.
      </p>
      {error && <p role="alert" className="error-text" style={{ marginTop: 10 }}>{error}</p>}
    </div>
  )
}
