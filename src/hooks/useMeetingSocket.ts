//useMeetingSocket

import { useEffect, useEffectEvent, useState } from 'react'
import { API_URL, tokenStore } from '../api/client'
import type { MeetingEvent } from '../api/events'

const MAX_RETRIES = 8

export type SocketState = 'connecting' | 'open' | 'reconnecting' | 'closed'

export function useMeetingSocket(meetingId: string, onEvent: (event: MeetingEvent) => void) {
  const [state, setState] = useState<SocketState>('connecting')
  const handleEvent = useEffectEvent(onEvent)

  useEffect(() => {
    let socket: WebSocket
    let timer: number | undefined
    let retries = 0
    let stopped = false

    function connect() {
      const url = new URL(`${API_URL.replace(/^http/, 'ws')}/ws/meetings/${meetingId}`)
      url.searchParams.set('token', tokenStore.get() ?? '')
      socket = new WebSocket(url)

      socket.onmessage = (message) => {
        const event = JSON.parse(message.data) as MeetingEvent
        if (event.kind === 'connected') {
          retries = 0
          setState('open')
        }
        if (event.kind !== 'ping') handleEvent(event)
      }

      socket.onclose = (e) => {
        if (stopped) return
        // 1008: ditolak server, mencoba lagi tidak ada gunanya
        if (e.code === 1008 || retries >= MAX_RETRIES) {
          setState('closed')
          return
        }
        setState('reconnecting')
        timer = window.setTimeout(connect, Math.min(1000 * 2 ** retries++, 15000))
      }
    }

    connect()
    return () => {
      stopped = true
      window.clearTimeout(timer)
      socket.close()
    }
  }, [meetingId])

  return state
}
