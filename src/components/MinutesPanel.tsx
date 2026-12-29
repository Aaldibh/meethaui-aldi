import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fileUrl } from '../api/client'
import { createMinutes, getMinutes, previewUrl } from '../api/minutes'

export function MinutesPanel({ meetingId }: { meetingId: string }) {
  const queryClient = useQueryClient()
  const queryKey = ['minutes', meetingId]
  const { data, error, isPending, refetch } = useQuery({
    queryKey,
    queryFn: () => getMinutes(meetingId),
  })
  const create = useMutation({
    mutationFn: () => createMinutes(meetingId),
    // muat ulang daftar, supaya status "usang" dari server ikut terbarui
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  })

  const docs = [...(data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => create.mutate()}
          disabled={create.isPending}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-white disabled:opacity-50"
        >
          {create.isPending ? 'Membuat notulen…' : 'Buat notulen (PDF dan DOCX)'}
        </button>
        <a href={previewUrl(meetingId)} target="_blank" rel="noreferrer" className="text-indigo-600 underline">
          Pratinjau
        </a>
      </div>
      {create.error && <p role="alert" className="text-red-600">{create.error.message}</p>}

      {isPending && <p role="status">Memuat daftar notulen…</p>}
      {error && (
        <p role="alert" className="text-red-600">
          {error.message}{' '}
          <button type="button" className="underline" onClick={() => refetch()}>Coba lagi</button>
        </p>
      )}
      {data?.length === 0 && <p>Belum ada notulen. Buat dokumen pertama untuk mengunduhnya.</p>}

      <ul className="divide-y divide-slate-200">
        {docs.map((doc) => (
          <li key={doc.id} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="truncate">{doc.filename}</p>
              <p className="text-sm text-slate-500">
                {new Date(doc.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              {doc.stale && (
                <p className="text-sm text-amber-700">Transkrip sudah berubah, sebaiknya buat ulang.</p>
              )}
            </div>
            <a href={fileUrl(doc.url)} className="shrink-0 text-indigo-600 underline">
              Unduh {doc.format.toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}