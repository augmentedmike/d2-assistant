import { useEffect, useRef, useState } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { openUrl } from '@tauri-apps/plugin-opener'
import {
  STAR_ACKNOWLEDGED_KEY,
  STAR_OPEN_COUNT_KEY,
  shouldPromptForStar,
} from './starPrompt'

const REPOSITORY_URL = 'https://github.com/augmentedmike/d2-assistant'

// Module scope so React StrictMode's double mount does not count one open twice.
let countedThisSession = false

function readOpenCount(): number {
  const stored = Number(localStorage.getItem(STAR_OPEN_COUNT_KEY) ?? '0')
  return Number.isFinite(stored) ? stored : 0
}

function resetPromptCounter() {
  localStorage.setItem(STAR_OPEN_COUNT_KEY, '0')
}

export function useGitHubStarPrompt() {
  const [open, setOpen] = useState(false)
  const [starLinkOpened, setStarLinkOpened] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const allowClose = useRef(false)

  useEffect(() => {
    if (!isTauri()) return
    if (!countedThisSession) {
      countedThisSession = true
      localStorage.setItem(STAR_OPEN_COUNT_KEY, String(readOpenCount() + 1))
    }
    let mounted = true
    let unlisten: (() => void) | undefined
    void getCurrentWindow().onCloseRequested((event) => {
      const acknowledged = localStorage.getItem(STAR_ACKNOWLEDGED_KEY) === 'true'
      if (allowClose.current || !shouldPromptForStar(readOpenCount(), acknowledged)) return
      event.preventDefault()
      setStarLinkOpened(false)
      setError(null)
      setOpen(true)
    }).then((stopListening) => {
      if (mounted) unlisten = stopListening
      else stopListening()
    })
    return () => {
      mounted = false
      unlisten?.()
    }
  }, [])

  const closeApp = async (acknowledgeStar = false) => {
    if (acknowledgeStar) localStorage.setItem(STAR_ACKNOWLEDGED_KEY, 'true')
    else resetPromptCounter()
    allowClose.current = true
    setOpen(false)
    try {
      await getCurrentWindow().close()
    } catch (cause) {
      allowClose.current = false
      setError(cause instanceof Error ? cause.message : String(cause))
      setOpen(true)
    }
  }

  const openGitHub = async () => {
    setError(null)
    try {
      await openUrl(REPOSITORY_URL)
      setStarLinkOpened(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    }
  }

  return {
    open,
    starLinkOpened,
    error,
    openGitHub,
    closeLater: () => closeApp(),
    confirmStarAndClose: () => closeApp(true),
    cancel: () => {
      resetPromptCounter()
      setOpen(false)
    },
  }
}
