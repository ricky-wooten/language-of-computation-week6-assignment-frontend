import { useEffect, useState } from 'react'
import { api, getAll } from '../api.js'

// Copies and transfers only contain ids, so look up the titles shown on screen.
async function loadTitles(bookIds, options) {
  const unique = [...new Set(bookIds)]
  const books = await Promise.all(unique.map((id) => api.get(`/books/${id}`, {}, options)))
  return new Map(books.map((b) => [b.id, b.title]))
}

async function loadCopies(locationId, options) {
  const copies = await getAll('/copies', { location_id: locationId }, options)
  const titles = await loadTitles(copies.map((c) => c.book_id), options)
  return copies.map((copy) => ({ ...copy, title: titles.get(copy.book_id) }))
}

async function loadTransfers(options) {
  const [transfers, copies] = await Promise.all([
    getAll('/transfers', {}, options),
    getAll('/copies', {}, options),
  ])
  const copiesById = new Map(copies.map((c) => [c.id, c]))
  const titles = await loadTitles(transfers.map((t) => copiesById.get(t.copy_id)?.book_id), options)
  return transfers
    .map((t) => {
      const copy = copiesById.get(t.copy_id)
      return { ...t, barcode: copy?.barcode, title: titles.get(copy?.book_id) }
    })
    .sort((a, b) => b.transferred_at.localeCompare(a.transferred_at))
}

function TransferForm({ copy, locations, onMoved, onError }) {
  const others = locations.filter((l) => l.id !== copy.location_id)
  const [toId, setToId] = useState(others[0]?.id ?? '')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await api.post('/transfers', { copy_id: copy.id, to_location_id: Number(toId) })
      const name = locations.find((l) => l.id === Number(toId))?.name
      onMoved(`${copy.title} (${copy.barcode}) was moved to ${name}.`)
    } catch (e) {
      onError(e.message)
      setSaving(false)
    }
  }

  return (
    <form className="inline" onSubmit={submit}>
      <select aria-label={`Move ${copy.barcode} to`} value={toId} onChange={(e) => setToId(e.target.value)}>
        {others.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
      <button disabled={saving} aria-label={`Move ${copy.barcode}`}>Move</button>
    </form>
  )
}

export default function Locations() {
  const [locations, setLocations] = useState(null)
  const [selectedId, setSelectedId] = useState('')
  // Bumping this number reloads the copies and the history after a move.
  const [version, setVersion] = useState(0)
  const [copies, setCopies] = useState(null)
  const [transfers, setTransfers] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getAll('/locations', {}, { signal: controller.signal })
      .then((items) => {
        setLocations(items)
        setSelectedId((id) => id || String(items[0]?.id ?? ''))
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const controller = new AbortController()
    loadCopies(selectedId, { signal: controller.signal })
      .then((items) => setCopies({ locationId: selectedId, items }))
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [selectedId, version])

  useEffect(() => {
    const controller = new AbortController()
    loadTransfers({ signal: controller.signal })
      .then(setTransfers)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [version])

  const locationName = new Map((locations ?? []).map((l) => [l.id, l.name]))
  // Only show copies once the ones for the selected location have arrived.
  const shownCopies = copies?.locationId === selectedId ? copies.items : null

  return (
    <>
      <h1>Locations</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {!locations && !error && <p>Loading…</p>}

      {locations && (
        <table>
          <thead>
            <tr><th>Name</th><th>Kind</th><th>Address</th><th></th></tr>
          </thead>
          <tbody>
            {locations.map((l) => (
              <tr key={l.id}>
                <td>{l.name}</td>
                <td>{l.kind}</td>
                <td>{l.address}</td>
                <td>
                  <button
                    className={String(l.id) === selectedId ? undefined : 'secondary'}
                    onClick={() => {
                      setError('')
                      setMessage('')
                      setSelectedId(String(l.id))
                    }}
                  >
                    View copies
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selectedId && locations && (
        <>
          <h2>Copies at {locationName.get(Number(selectedId))}</h2>
          {!shownCopies && <p>Loading…</p>}
          {shownCopies && shownCopies.length === 0 && <p>No copies are here.</p>}
          {shownCopies && shownCopies.length > 0 && (
            <table>
              <thead>
                <tr><th>Book</th><th>Barcode</th><th>Status</th><th>Move to</th></tr>
              </thead>
              <tbody>
                {shownCopies.map((copy) => (
                  <tr key={copy.id}>
                    <td>{copy.title}</td>
                    <td>{copy.barcode}</td>
                    <td>{copy.status}</td>
                    <td>
                      {copy.status === 'available' ? (
                        <TransferForm
                          copy={copy}
                          locations={locations}
                          onError={(text) => {
                            setMessage('')
                            setError(text)
                          }}
                          onMoved={(text) => {
                            setError('')
                            setMessage(text)
                            setVersion((v) => v + 1)
                          }}
                        />
                      ) : (
                        'Only available copies can move'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      <h2>Transfer history</h2>
      {!transfers && !error && <p>Loading…</p>}
      {transfers && transfers.length === 0 && <p>No transfers yet.</p>}
      {transfers && transfers.length > 0 && (
        <table>
          <thead>
            <tr><th>When</th><th>Book</th><th>Barcode</th><th>From</th><th>To</th></tr>
          </thead>
          <tbody>
            {transfers.map((t) => (
              <tr key={t.id}>
                <td>{new Date(t.transferred_at).toLocaleString()}</td>
                <td>{t.title}</td>
                <td>{t.barcode}</td>
                <td>{locationName.get(t.from_location_id)}</td>
                <td>{locationName.get(t.to_location_id)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
