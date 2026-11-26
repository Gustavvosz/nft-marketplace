import { setupWorker } from 'msw/browser'
import { resetDb } from './db'
import { duplicateLastNftEvent, emitStaleNftEvent, updateNft, type NftPatch } from './events'
import { handlers } from './handlers'
import { SCENARIOS, getScenario, initScenarioFromUrl, setScenario } from './scenarios'
import { dropConnections } from './socket'

declare global {
  interface Window {
    __kurioMock?: {
      scenarios: string[]
      current: () => string
      setScenario: (id: string) => string
      reset: (id?: string) => Promise<void>
      updateNft: (id: string, patch: NftPatch) => Promise<unknown>
      duplicateLastNftEvent: () => void
      emitStaleNftEvent: (id: string) => Promise<void>
      dropSockets: () => void
    }
  }
}

export async function startMocks() {
  initScenarioFromUrl()
  const worker = setupWorker(...handlers)
  await worker.start({
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
  window.__kurioMock = {
    scenarios: Object.keys(SCENARIOS),
    current: () => getScenario().id,
    setScenario: (id) => setScenario(id).id,
    reset: async (id = 'default') => {
      setScenario(id)
      await resetDb(id)
    },
    updateNft: (id, patch) => updateNft(id, patch),
    duplicateLastNftEvent,
    emitStaleNftEvent,
    dropSockets: dropConnections,
  }
}
