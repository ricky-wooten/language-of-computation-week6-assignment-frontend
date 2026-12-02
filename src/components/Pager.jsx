export default function Pager({ offset, limit, total, onChange }) {
  if (total <= limit) return null
  return (
    <div className="pager">
      <button type="button" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>
        Previous
      </button>
      <span>Page {Math.floor(offset / limit) + 1} of {Math.ceil(total / limit)}</span>
      <button type="button" disabled={offset + limit >= total} onClick={() => onChange(offset + limit)}>
        Next
      </button>
    </div>
  )
}
