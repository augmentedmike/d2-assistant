import { useEffect, useRef, useState } from 'react'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { openUrl } from '@tauri-apps/plugin-opener'

const STAR_ACKNOWLEDGED_KEY = 'd2-assistant.github-star-acknowledged'
const REPOSITORY_URL = 'https://github.com/augmentedmike/d2-assistant'

export function useGitHubStarPrompt() {
  const [open, setOpen] = useState(false)
  const [starLinkOpened, setStarLinkOpened] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const allowClose = useRef(false)

  useEffect(() => {
    if (!isTauri()) return
    let mounted = true
    let unlisten: (() => void) | undefined
    void getCurrentWindow().onCloseRequested((event) => {
      if (allowClose.current || localStorage.getItem(STAR_ACKNOWLEDGED_KEY) === 'true') return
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
    cancel: () => setOpen(false),
  }
}
