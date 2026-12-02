import { useEffect, useState } from 'react'
import { api, getAll } from '../api.js'

// Loans only contain ids, so look up the names shown on screen.
async function loadLoans(view, options) {
  // "Out" means every unreturned loan: active plus overdue.
  const statuses = view === 'out' ? ['overdue', 'active'] : ['returned']
  const [lists, members, copies, locations] = await Promise.all([
    Promise.all(statuses.map((status) => getAll('/loans', { status }, options))),
    getAll('/members', {}, options),
    getAll('/copies', {}, options),
    getAll('/locations', {}, options),
  ])
  const loans = lists.flat()
  const memberNames = new Map(members.map((m) => [m.id, m.name]))
  const bookIds = new Map(copies.map((c) => [c.id, c.book_id]))
  const neededBooks = [...new Set(loans.map((loan) => bookIds.get(loan.copy_id)))]
  const books = await Promise.all(neededBooks.map((id) => api.get(`/books/${id}`, {}, options)))
  const titles = new Map(books.map((b) => [b.id, b.title]))
  return {
    view,
    locations,
    loans: loans.map((loan) => ({
      ...loan,
      title: titles.get(bookIds.get(loan.copy_id)),
      member: memberNames.get(loan.member_id),
    })),
  }
}

function ReturnForm({ loan, locations, onReturned, onError }) {
  const [locationId, setLocationId] = useState(loan.checkout_location_id)
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      await api.post(`/loans/${loan.id}/return`, { location_id: Number(locationId) })
      onReturned(`${loan.title} was returned.`)
    } catch (e) {
      onError(e.message)
      setSaving(false)
    }
  }

  return (
    <form className="inline" onSubmit={submit}>
      <select aria-label={`Return location for ${loan.title}`} value={locationId} onChange={(e) => setLocationId(e.target.value)}>
        {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
      <button disabled={saving} aria-label={`Return ${loan.title}`}>Return</button>
    </form>
  )
}

export default function Loans() {
  // A new object reloads the list, even when the view is the same.
  const [query, setQuery] = useState({ view: 'out' })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    loadLoans(query.view, { signal: controller.signal })
      .then((result) => {
        setData(result)
        setError('')
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [query])

  const out = data?.view === 'out'

  return (
    <>
      <h1>Loans</h1>
      <div className="toolbar">
        <label>
          Show{' '}
          <select
            value={query.view}
            onChange={(e) => {
              setMessage('')
              setQuery({ view: e.target.value })
            }}
          >
            <option value="out">Books out</option>
            <option value="returned">Returned</option>
          </select>
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && data.loans.length === 0 && <p>{out ? 'No books are out.' : 'No returned loans yet.'}</p>}
      {data && data.loans.length > 0 && (
        <table>
          <thead>
            <tr><th>Book</th><th>Member</th><th>Due</th><th>Status</th><th>{out ? 'Return to' : 'Returned'}</th></tr>
          </thead>
          <tbody>
            {data.loans.map((loan) => (
              <tr key={loan.id}>
                <td>{loan.title}</td>
                <td>{loan.member}</td>
                <td>{loan.due_date}</td>
                <td className={loan.status === 'overdue' ? 'overdue' : undefined}>{loan.status}</td>
                <td>
                  {out ? (
                    <ReturnForm
                      loan={loan}
                      locations={data.locations}
                      onError={setError}
                      onReturned={(text) => {
                        setMessage(text)
                        setQuery({ ...query })
                      }}
                    />
                  ) : (
                    new Date(loan.returned_at).toLocaleDateString()
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
