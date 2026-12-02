import { useEffect, useState } from 'react'
import { api, getAll } from '../api.js'

// The backend compares due dates in UTC.
function utcDate(daysFromNow) {
  return new Date(Date.now() + daysFromNow * 86400000).toISOString().slice(0, 10)
}

export default function CheckoutForm({ book, onDone, onCancel }) {
  const [members, setMembers] = useState(null)
  const [memberId, setMemberId] = useState('')
  const [dueDate, setDueDate] = useState(() => utcDate(14))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getAll('/members', {}, { signal: controller.signal })
      .then((all) => setMembers(all.filter((m) => m.active)))
      .catch((e) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
    return () => controller.abort()
  }, [])

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      // A loan is for one physical copy, so pick an available one.
      const copies = await api.get('/copies', { book_id: book.id, status: 'available', limit: 1 })
      if (copies.items.length === 0) throw new Error('No copy of this book is available.')
      const loan = await api.post('/loans', {
        copy_id: copies.items[0].id,
        member_id: Number(memberId),
        due_date: dueDate,
      })
      const member = members.find((m) => m.id === loan.member_id)
      onDone(`${book.title} is checked out to ${member.name}, due ${loan.due_date}.`)
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Check out: {book.title}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Member
        <select required value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          <option value="">{members ? 'Choose a member' : 'Loading…'}</option>
          {members?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </label>
      <label>
        Due date
        <input type="date" required min={utcDate(0)} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      <div className="actions">
        <button disabled={saving || !members}>Check out</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
