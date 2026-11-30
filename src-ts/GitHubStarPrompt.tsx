type Props = {
  open: boolean
  starLinkOpened: boolean
  error: string | null
  onStar: () => void
  onLater: () => void
  onCancel: () => void
  onConfirmStar: () => void
}

export default function GitHubStarPrompt({ open, starLinkOpened, error, onStar, onLater, onCancel, onConfirmStar }: Props) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" role="presentation">
      <section className="w-full max-w-md rounded-xl border border-red-900/80 bg-neutral-950 p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="star-prompt-title">
        <div className="mb-4 grid h-11 w-11 place-items-center rounded-full border border-amber-700/60 bg-amber-950/30 text-2xl text-amber-200" aria-hidden="true">☆</div>
        <h2 id="star-prompt-title" className="text-xl font-bold text-amber-100">Enjoying D2 Assistant?</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-300">A GitHub star helps other Diablo II players find this free, offline tool. If it’s been useful, please consider starring the project.</p>
        {starLinkOpened && <p className="mt-4 rounded border border-neutral-800 bg-neutral-900 p-3 text-sm leading-relaxed text-gray-300">After you star the repository in your browser, confirm below. D2 Assistant cannot detect stars automatically.</p>}
        {error && <p className="mt-3 rounded border border-red-900 bg-red-950/30 p-3 text-sm text-red-200" role="alert">Could not complete that action: {error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {starLinkOpened ? (
            <button type="button" onClick={onConfirmStar} className="rounded bg-red-900 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-red-800">I starred it — close app</button>
          ) : (
            <button type="button" onClick={onStar} className="rounded bg-red-900 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-red-800">☆ Star on GitHub</button>
          )}
          <button type="button" onClick={onLater} className="rounded border border-neutral-700 px-4 py-2 text-sm text-gray-200 hover:bg-neutral-800">Later</button>
          <button type="button" onClick={onCancel} className="rounded border border-neutral-700 px-4 py-2 text-sm text-gray-400 hover:bg-neutral-800">Cancel</button>
        </div>
      </section>
    </div>
  )
}
