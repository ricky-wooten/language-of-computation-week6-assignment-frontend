import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import Books from './pages/Books.jsx'
import Loans from './pages/Loans.jsx'
import Locations from './pages/Locations.jsx'
import Members from './pages/Members.jsx'

export default function App() {
  return (
    <>
      <header>
        <strong>Community Library</strong>
        <nav>
          <NavLink to="/books">Books</NavLink>
          <NavLink to="/members">Members</NavLink>
          <NavLink to="/loans">Loans</NavLink>
          <NavLink to="/locations">Locations</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/books" element={<Books />} />
          <Route path="/members" element={<Members />} />
          <Route path="/loans" element={<Loans />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="*" element={<Navigate to="/books" replace />} />
        </Routes>
      </main>
    </>
  )
}
