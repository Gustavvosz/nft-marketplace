import { useNotices, useRealtimeOnline } from '@/lib/announce'

export function Announcer() {
  const notices = useNotices()
  const online = useRealtimeOnline()
  return (
    <>
      {!online && (
        <div role="status" className="fixed inset-x-0 top-0 z-50 bg-surface-2 px-4 py-2 text-center text-sm text-muted">
          Conexao em tempo real interrompida. Tentando reconectar...
        </div>
      )}
      <div role="status" aria-live="polite" className="fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,28rem)] -translate-x-1/2 flex-col gap-2">
        {notices.map((n) => (
          <p
            key={n.id}
            className={`rounded-md border px-4 py-3 text-sm ${
              n.tone === 'error' ? 'border-danger bg-surface text-danger' : n.tone === 'success' ? 'border-success bg-surface text-success' : 'border-copper bg-surface text-text'
            }`}
          >
            {n.message}
          </p>
        ))}
      </div>
    </>
  )
}
