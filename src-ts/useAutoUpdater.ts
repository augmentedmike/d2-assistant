import { useEffect, useRef, useState } from 'react'
import { relaunch } from '@tauri-apps/plugin-process'
import { check } from '@tauri-apps/plugin-updater'
import type { Update } from '@tauri-apps/plugin-updater'

type UpdaterStatus = 'idle' | 'checking' | 'downloading' | 'current' | 'ready' | 'error'

interface DownloadedUpdate {
  version: string
  notes: string | null
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function useAutoUpdater() {
  const [enabled, setEnabledState] = useState(() => localStorage.getItem('d2-assistant.auto-updates') !== 'false')
  const [status, setStatus] = useState<UpdaterStatus>('idle')
  const [message, setMessage] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const [downloadedUpdate, setDownloadedUpdate] = useState<DownloadedUpdate | null>(null)
  const [installing, setInstalling] = useState(false)
  const pendingUpdate = useRef<Update | null>(null)
  const generation = useRef(0)

  const setEnabled = (nextEnabled: boolean) => {
    if (!nextEnabled) {
      closePendingUpdate(pendingUpdate)
      setDownloadedUpdate(null)
      setProgress(null)
      setStatus('idle')
      setMessage('Automatic update checks are off.')
    }
    setEnabledState(nextEnabled)
  }

  useEffect(() => {
    localStorage.setItem('d2-assistant.auto-updates', String(enabled))
  }, [enabled])

  useEffect(() => {
    const runId = ++generation.current
    if (!enabled || import.meta.env.DEV) return

    const timeout = window.setTimeout(() => {
      void checkAndDownloadUpdate(runId, {
        pendingUpdate,
        generation,
        setStatus,
        setMessage,
        setProgress,
        setDownloadedUpdate,
      })
    }, 0)

    return () => {
      window.clearTimeout(timeout)
      if (generation.current === runId) generation.current += 1
      closePendingUpdate(pendingUpdate)
    }
  }, [enabled])

  const install = async () => {
    const update = pendingUpdate.current
    if (!update || installing) return
    setInstalling(true)
    try {
      await update.install()
      // The Windows installer exits and restarts the app. macOS and Linux need
      // an explicit relaunch to start the updated bundle.
      if (!/windows/i.test(navigator.userAgent)) await relaunch()
    } catch (error) {
      setInstalling(false)
      setStatus('error')
      setMessage(`Could not install the update: ${errorMessage(error)}`)
    }
  }

  const dismiss = async () => {
    closePendingUpdate(pendingUpdate)
    setDownloadedUpdate(null)
    setStatus('idle')
    setMessage('Update postponed. It will be checked again the next time D2 Assistant opens.')
  }

  return { enabled, setEnabled, status, message, progress, downloadedUpdate, installing, install, dismiss }
}

interface UpdateStateSetters {
  setStatus: (status: UpdaterStatus) => void
  setMessage: (message: string) => void
  setProgress: (progress: number | null) => void
  setDownloadedUpdate: (update: DownloadedUpdate | null) => void
}

async function checkAndDownloadUpdate(
  runId: number,
  state: UpdateStateSetters & { pendingUpdate: React.MutableRefObject<Update | null>; generation: React.MutableRefObject<number> },
) {
  state.setStatus('checking')
  state.setMessage('Checking GitHub for a stable update…')
  let acquiredUpdate: Update | null = null
  try {
    const update = await check({ timeout: 20_000 })
    acquiredUpdate = update
    if (runId !== state.generation.current) {
      if (update) await update.close()
      return
    }
    if (!update) {
      state.setStatus('current')
      state.setMessage('D2 Assistant is up to date.')
      return
    }

    state.pendingUpdate.current = update
    state.setStatus('downloading')
    state.setMessage(`Downloading version ${update.version} in the background…`)
    let downloadedBytes = 0
    let contentLength: number | null = null
    await update.download((event) => {
      if (runId !== state.generation.current) return
      if (event.event === 'Started') {
        contentLength = event.data.contentLength ?? null
        state.setProgress(contentLength ? 0 : null)
      } else if (event.event === 'Progress') {
        downloadedBytes += event.data.chunkLength
        if (contentLength) {
          state.setProgress(Math.min(100, Math.floor((downloadedBytes / contentLength) * 100)))
        }
      } else {
        state.setProgress(100)
      }
    })
    if (runId !== state.generation.current) {
      state.pendingUpdate.current = null
      await update.close()
      return
    }
    state.setDownloadedUpdate({ version: update.version, notes: update.body?.trim() || null })
    state.setStatus('ready')
    state.setMessage(`Version ${update.version} is downloaded and ready to install.`)
  } catch (error) {
    if (acquiredUpdate && state.pendingUpdate.current === acquiredUpdate) {
      state.pendingUpdate.current = null
      closeUpdate(acquiredUpdate)
    }
    if (runId === state.generation.current) {
      state.setStatus('error')
      state.setMessage(`Update check failed: ${errorMessage(error)}`)
    }
  }
}

function closePendingUpdate(pendingUpdate: React.MutableRefObject<Update | null>) {
  const update = pendingUpdate.current
  pendingUpdate.current = null
  if (update) closeUpdate(update)
}

function closeUpdate(update: Update) {
  void update.close().catch(() => {})
}
