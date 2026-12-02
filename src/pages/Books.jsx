import { useEffect, useState } from 'react'
import { api } from '../api.js'

// Starter page: proves the frontend can reach the backend.
// Search, paging, details and checkout are built on a feature branch.
export default function Books() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/books', { limit: 20 }, { signal: controller.signal })
      .then(setData)
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [])

  return (
    <>
      <h1>Books</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <p>Showing {data.items.length} of {data.total.toLocaleString()} books</p>
          <table>
            <thead>
              <tr><th>Title</th><th>Authors</th><th>Available copies</th></tr>
            </thead>
            <tbody>
              {data.items.map((book) => (
                <tr key={book.id}>
                  <td>{book.title}</td>
                  <td>{book.authors}</td>
                  <td>{book.available_copies} of {book.total_copies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
