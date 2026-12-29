/* Merekam mikrofon (dan layar bila dipilih), lalu mengirim hasilnya lewat endpoint upload. */
import { useEffect, useRef, useState } from 'react'
import { uploadMeeting } from '../api/meetings'

interface Props {
  onUploaded: (id: string) => void
  onBusyChange: (busy: boolean) => void
}

type State = 'idle' | 'starting' | 'recording' | 'paused' | 'uploading' | 'failed'

const STATUS: Record<State, string> = {
  idle: 'Belum merekam',
  starting: 'Meminta izin...',
  recording: 'Sedang merekam',
  paused: 'Rekaman dijeda',
  uploading: 'Mengunggah rekaman...',
  failed: 'Rekaman belum terkirim',
}

export default function LiveRecorder({ onUploaded, onBusyChange }: Props) {
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const audio = useRef<AudioContext | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const startedAt = useRef('')
  const discarded = useRef(false)
  const sources = useRef<MediaStream[]>([])
  const [withScreen, setWithScreen] = useState(false)
  const [state, setState] = useState<State>('idle')
  const [seconds, setSeconds] = useState(0)
  const [title, setTitle] = useState('')
  const [language, setLanguage] = useState('Indonesian')
  const [file, setFile] = useState<{ blob: Blob; name: string; url: string } | null>(null)
  const [error, setError] = useState('')
  const active = state === 'recording' || state === 'paused'
  const busy = state !== 'idle'

  function release() {
    sources.current.forEach((stream) => stream.getTracks().forEach((track) => track.stop()))
    sources.current = []
    void audio.current?.close()
    audio.current = null
  }

  // saat komponen dilepas (mis. logout), buang rekaman dan matikan mikrofon
  useEffect(() => {
    discarded.current = false
    return () => {
      discarded.current = true
      release()
    }
  }, [])

  useEffect(() => {
    onBusyChange(busy)
    if (!busy) return
    // peringatan sebelum refresh atau menutup tab
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy, onBusyChange])

  useEffect(() => {
    if (state !== 'recording') return
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [state])

  // gelombang suara, sekaligus tanda bahwa suara tertangkap
  function drawWave(context: AudioContext, analyser: AnalyserNode) {
    const data = new Uint8Array(analyser.fftSize)

    function draw() {
      if (audio.current !== context) return
      const el = canvas.current
      const g = el?.getContext('2d')
      if (el && g) {
        analyser.getByteTimeDomainData(data)
        g.clearRect(0, 0, el.width, el.height)
        g.beginPath()
        data.forEach((value, i) =>
          g.lineTo((i / data.length) * el.width, (value / 255) * el.height),
        )
        g.strokeStyle = '#115e59'
        g.stroke()
      }
      requestAnimationFrame(draw)
    }
    draw()
  }

  async function upload(blob: Blob, name: string) {
    const form = new FormData()
    form.append('file', blob, name)
    if (title.trim()) form.append('title', title.trim())
    form.append('language', language)
    form.append('started_at', startedAt.current)
    setError('')
    setState('uploading')
    try {
      const meeting = await uploadMeeting(form)
      setState('idle')
      onUploaded(meeting.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rekaman gagal diunggah')
      setState('failed')
    }
  }

  // menggabungkan suara mikrofon dengan suara layar, dan gambar layar bila ada
  async function openStream() {
    let screen: MediaStream | null = null
    if (withScreen) {
      screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      sources.current.push(screen)
    }
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
    sources.current.push(mic)

    const context = new AudioContext()
    audio.current = context
    const analyser = context.createAnalyser()
    const output = context.createMediaStreamDestination()
    for (const stream of sources.current) {
      if (stream.getAudioTracks().length === 0) continue
      const source = context.createMediaStreamSource(stream)
      source.connect(analyser)
      source.connect(output)
    }
    drawWave(context, analyser)

    const video = screen?.getVideoTracks() ?? []
    return new MediaStream([...video, ...output.stream.getAudioTracks()])
  }

  async function start() {
    setError('')
    setSeconds(0)
    setState('starting')
    try {
      const stream = await openStream()
      if (discarded.current) return release()
      const instance = new MediaRecorder(stream)
      // tombol "Stop sharing" dari browser juga mengakhiri rekaman
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (instance.state !== 'inactive') instance.stop()
      })
      recorder.current = instance
      chunks.current = []
      instance.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.current.push(e.data)
      }
      instance.onstop = () => {
        release()
        if (discarded.current) return
        const blob = new Blob(chunks.current, { type: instance.mimeType })
        const mp4 = withScreen ? 'mp4' : 'm4a'
        const name = `rekaman-rapat.${blob.type.includes('mp4') ? mp4 : 'webm'}`
        // disimpan dulu, supaya tidak hilang kalau upload gagal
        setFile({ blob, name, url: URL.createObjectURL(blob) })
        void upload(blob, name)
      }
      startedAt.current = new Date().toISOString()
      instance.start(1000)
      setState('recording')
    } catch {
      release()
      setError('Rekaman tidak bisa dimulai. Periksa izin mikrofon dan berbagi layar di browser.')
      setState('idle')
    }
  }

  function togglePause() {
    if (state === 'recording') {
      recorder.current?.pause()
      setState('paused')
    } else {
      recorder.current?.resume()
      setState('recording')
    }
  }

  function discard() {
    if (!window.confirm('Buang rekaman ini?')) return
    if (file) URL.revokeObjectURL(file.url)
    setFile(null)
    setSeconds(0)
    setError('')
    setState('idle')
  }

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <div className="space-y-4">
      <label className="label">
        Judul <span className="font-normal text-stone-500">(opsional)</span>
        <input
          className="field"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={state === 'uploading'}
        />
      </label>
      <label className="label">
        Bahasa
        <select
          className="field"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          disabled={state === 'uploading'}
        >
          <option value="Indonesian">Indonesia</option>
          <option value="English">Inggris</option>
          <option value="auto">Otomatis</option>
        </select>
      </label>

      {/* rekam layar tidak tersedia di sebagian besar browser HP */}
      {'getDisplayMedia' in (navigator.mediaDevices ?? {}) && (
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={withScreen}
            disabled={busy}
            onChange={(e) => setWithScreen(e.target.checked)}
          />
          <span>
            Rekam layar juga
            <span className="block text-xs text-stone-500">
              Untuk rapat online. Pilih tab rapat dan aktifkan bagikan audio.
            </span>
          </span>
        </label>
      )}

      <div className="rounded-md border border-stone-200 p-4 text-center">
        <p className="text-sm text-stone-600" role="status">
          {STATUS[state]}
        </p>
        <p className="my-2 text-3xl font-semibold tabular-nums">{clock}</p>
        <canvas
          ref={canvas}
          width={300}
          height={48}
          hidden={!active}
          className="h-12 w-full"
          aria-hidden
        />

        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {(state === 'idle' || state === 'starting') && (
            <button className="btn btn-primary" onClick={start} disabled={state === 'starting'}>
              Mulai merekam
            </button>
          )}
          {active && (
            <>
              <button className="btn" onClick={togglePause}>
                {state === 'paused' ? 'Lanjutkan' : 'Jeda'}
              </button>
              <button className="btn btn-primary" onClick={() => recorder.current?.stop()}>
                Selesai dan proses
              </button>
            </>
          )}
          {state === 'failed' && file && (
            <>
              <button className="btn btn-primary" onClick={() => upload(file.blob, file.name)}>
                Kirim lagi
              </button>
              <a className="btn" href={file.url} download={file.name}>
                Unduh rekaman
              </a>
              <button className="btn btn-danger" onClick={discard}>
                Buang
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  )
}