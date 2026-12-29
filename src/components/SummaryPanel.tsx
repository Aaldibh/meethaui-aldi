import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { getMeetingResume, regenerateResume } from '../api/meetings'

interface Props {
  meetingId: string
  onSeek?: (seconds: number) => void
}

const formatTime = (sec: number) => {
  const s = Math.floor(sec)
  const h = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

function TimeButton({ sec, onSeek }: { sec: number | null; onSeek?: Props['onSeek'] }) {
  if (sec == null) return null
  return (
    <button
      type="button"
      onClick={() => onSeek?.(sec)}
      aria-label={`Putar dari ${formatTime(sec)}`}
      className="shrink-0 text-sm tabular-nums text-blue-700 underline-offset-2 hover:underline focus-visible:outline-2"
    >
      {formatTime(sec)}
    </button>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{title}</h3>
      {children}
    </section>
  )
}

export function SummaryPanel({ meetingId, onSeek }: Props) {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['meeting-resume', meetingId],
    queryFn: () => getMeetingResume(meetingId),
    // polling selama resume masih diproses, juga setelah halaman di-refresh
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status === 'queued' || status === 'running' ? 3000 : false
    },
  })

  const queryClient = useQueryClient()
  const generate = useMutation({
    mutationFn: () => regenerateResume(meetingId),
    // respons berstatus queued/running akan menyalakan polling di atas
    onSuccess: (result) => queryClient.setQueryData(['meeting-resume', meetingId], result),
  })

  if (isPending) return <p role="status">Memuat ringkasan…</p>

  // error saat polling tidak menghapus data yang sudah tampil
  if (!data) {
    return (
      <div role="alert" className="space-y-2">
        <p>Ringkasan gagal dimuat. {error?.message}</p>
        <button type="button" className="underline" onClick={() => refetch()}>
          Coba lagi
        </button>
      </div>
    )
  }

  const { status, summary, job } = data
  const busy = status === 'queued' || status === 'running'

  const generateButton = !busy && (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => generate.mutate()}
        disabled={generate.isPending}
        className="rounded-lg bg-indigo-600 px-3 py-2 text-white disabled:opacity-50"
      >
        {summary ? 'Buat ulang ringkasan' : 'Buat ringkasan'}
      </button>
      {generate.error && <p role="alert" className="text-red-600">{generate.error.message}</p>}
    </div>
  )

  if (!summary) {
    if (busy) return <p role="status">{job?.message ?? 'Ringkasan sedang dibuat…'}</p>
    return (
      <div className="space-y-3">
        {status === 'failed' ? (
          <p role="alert">Ringkasan gagal dibuat. {job?.error}</p>
        ) : (
          <p>Belum ada ringkasan untuk rapat ini.</p>
        )}
        {generateButton}
      </div>
    )
  }

  return (
    <div className="max-w-prose space-y-8 wrap-break-word">
      {busy && <p role="status">Versi baru sedang dibuat…</p>}
      {status === 'failed' && (
        <p role="alert">Pembuatan versi baru gagal. {job?.error}</p>
      )}
      {summary.stale && (
        <p className="border-l-4 border-amber-500 pl-3">
          Transkrip sudah berubah sejak ringkasan ini dibuat.
        </p>
      )}
      {summary.warnings?.map((w, i) => (
        <p key={i} className="border-l-4 border-amber-500 pl-3">{w}</p>
      ))}

      {generateButton}

      <Section title="Ringkasan umum">
        <p className="leading-relaxed whitespace-pre-line">{summary.overview}</p>
      </Section>

      <Section title="Tindak lanjut">
        {summary.actions.length === 0 && <p>Tidak ada tindak lanjut.</p>}
        <ul className="divide-y divide-gray-200">
          {summary.actions.map((a, i) => (
            <li key={i} className="flex items-start justify-between gap-4 py-3">
              <div>
                <p>{a.task}</p>
                <p className="text-sm text-gray-600">
                  PIC: {a.pic?.name ?? a.pic_text ?? 'belum ditentukan'}
                  {a.due_text && `, tenggat: ${a.due_text}`}
                </p>
              </div>
              <TimeButton sec={a.evidence_sec} onSeek={onSeek} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Keputusan">
        {summary.decisions.length === 0 && <p>Tidak ada keputusan.</p>}
        <ul className="space-y-2">
          {summary.decisions.map((d, i) => (
            <li key={i} className="flex items-start justify-between gap-4">
              <p>{d.text}</p>
              <TimeButton sec={d.evidence_sec} onSeek={onSeek} />
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Pokok pembahasan">
        {summary.topics.length === 0 && <p>Tidak ada pokok pembahasan.</p>}
        {summary.topics.map((t, i) => (
          <article key={i} className="space-y-1">
            <div className="flex items-start justify-between gap-4">
              <h4 className="font-medium">{t.title}</h4>
              <TimeButton sec={t.start_sec} onSeek={onSeek} />
            </div>
            <p className="leading-relaxed whitespace-pre-line">{t.body}</p>
            {t.people.length > 0 && (
              <p className="text-sm text-gray-600">
                {t.people.map((p) => p.name).join(', ')}
              </p>
            )}
          </article>
        ))}
      </Section>
    </div>
  )
}