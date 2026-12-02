import { useEffect, useState } from 'react'
import { api } from '../api.js'
import Pager from '../components/Pager.jsx'

const LIMIT = 20
const EMPTY = { name: '', email: '', active: true }

function MemberForm({ member, onSaved, onCancel }) {
  const [form, setForm] = useState(
    member ? { name: member.name, email: member.email, active: member.active } : EMPTY,
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const saved = member
        ? await api.put(`/members/${member.id}`, form)
        : await api.post('/members', form)
      onSaved(`${saved.name} was ${member ? 'updated' : 'added'}.`)
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{member ? `Edit ${member.name}` : 'Add a member'}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Name
        <input required maxLength={200} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label>
        Email
        <input type="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label className="check">
        <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
        Active (can borrow books)
      </label>
      <div className="actions">
        <button disabled={saving}>Save</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function Members() {
  // A new object reloads the list, even when the values are the same.
  const [query, setQuery] = useState({ offset: 0 })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  // null: form closed, 'new': adding, otherwise the member being edited
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/members', { ...query, limit: LIMIT }, { signal: controller.signal })
      .then((result) => {
        setData(result)
        setError('')
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [query])

  function open(value) {
    setMessage('')
    setEditing(value)
    window.scrollTo(0, 0)
  }

  function saved(text) {
    setEditing(null)
    setMessage(text)
    setQuery({ ...query })
  }

  return (
    <>
      <h1>Members</h1>
      <div className="toolbar">
        <button type="button" onClick={() => open('new')}>Add member</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {editing && (
        <MemberForm
          key={editing.id ?? 'new'}
          member={editing === 'new' ? null : editing}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}
      {!data && !error && <p>Loading…</p>}
      {data && (
        <>
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {data.items.map((member) => (
                <tr key={member.id}>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{member.active ? 'Active' : 'Inactive'}</td>
                  <td>
                    <button type="button" aria-label={`Edit ${member.name}`} onClick={() => open(member)}>Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager offset={data.offset} limit={data.limit} total={data.total} onChange={(offset) => setQuery({ offset })} />
        </>
      )}
    </>
  )
}
