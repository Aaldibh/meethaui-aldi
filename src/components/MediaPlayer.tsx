import { useState, type Ref } from 'react'
import { fileUrl } from '../api/client'
import type { Media } from '../api/meetings'

interface Props {
  media: Media
  ref: Ref<HTMLVideoElement>
  onTime: (seconds: number) => void
}

export default function MediaPlayer({ media, ref, onTime }: Props) {
  const [src] = useState(() => fileUrl(media.url))
  const [failed, setFailed] = useState(false)

  const Player = (media.has_video ? 'video' : 'audio') as 'video'

  return (
    <>
      <Player
        ref={ref}
        src={src}
        controls
        preload="metadata"
        onError={() => setFailed(true)}
        onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)}
        className={`w-full rounded-lg ${media.has_video ? 'max-h-64' : ''}`}
      />

      {failed && (
        <p role="alert" className="text-center text-red-600">
          Gagal memuat media. Silakan coba lagi nanti.
        </p>
      )}
    </>
  )
}
