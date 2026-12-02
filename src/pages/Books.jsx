import { useEffect, useState } from 'react'
import { api } from '../api.js'
import CheckoutForm from '../components/CheckoutForm.jsx'
import Pager from '../components/Pager.jsx'

const LIMIT = 20

export default function Books() {
  const [text, setText] = useState('')
  // A new object reloads the list, even when the values are the same.
  const [query, setQuery] = useState({ q: '', offset: 0 })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/books', { ...query, limit: LIMIT }, { signal: controller.signal })
      .then((result) => {
        setData(result)
        setError('')
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [query])

  function search(event) {
    event.preventDefault()
    setSelected(null)
    setMessage('')
    setQuery({ q: text.trim(), offset: 0 })
  }

  function changePage(offset) {
    setSelected(null)
    setQuery({ ...query, offset })
  }

  function checkedOut(text) {
    setSelected(null)
    setMessage(text)
    setQuery({ ...query })
  }

  return (
    <>
      <h1>Books</h1>
      <form className="toolbar" role="search" onSubmit={search}>
        <input
          type="search"
          aria-label="Search by title or author"
          placeholder="Title or author"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button>Search</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {selected && (
        <CheckoutForm key={selected.id} book={selected} onDone={checkedOut} onCancel={() => setSelected(null)} />
      )}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <p>{data.total.toLocaleString()} books found</p>
          <table>
            <thead>
              <tr><th>Title</th><th>Authors</th><th>Available</th><th>Action</th></tr>
            </thead>
            <tbody>
              {data.items.map((book) => (
                <tr key={book.id}>
                  <td>{book.title}</td>
                  <td>{book.authors}</td>
                  <td>{book.total_copies ? `${book.available_copies} of ${book.total_copies}` : 'No copies'}</td>
                  <td>
                    <button
                      type="button"
                      aria-label={`Check out ${book.title}`}
                      disabled={book.available_copies === 0}
                      onClick={() => {
                        setMessage('')
                        setSelected(book)
                        window.scrollTo(0, 0)
                      }}
                    >
                      Check out
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager offset={data.offset} limit={data.limit} total={data.total} onChange={changePage} />
        </>
      )}
    </>
  )
}
