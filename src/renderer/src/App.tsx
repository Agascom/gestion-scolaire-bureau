import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './layout/AppLayout'
import DashboardPage from './pages/DashboardPage'
import ElevesPage from './pages/ElevesPage'
import ClassesPage from './pages/ClassesPage'
import EnseignantsPage from './pages/EnseignantsPage'
import FinancesPage from './pages/FinancesPage'
import NotesSaisiePage from './pages/NotesSaisiePage'
import BulletinsPage from './pages/BulletinsPage'
import ParametresPage from './pages/ParametresPage'

export default function App(): JSX.Element {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="/eleves" element={<ElevesPage />} />
        <Route path="/classes" element={<ClassesPage />} />
        <Route path="/enseignants" element={<EnseignantsPage />} />
        <Route path="/finances" element={<FinancesPage />} />
        <Route path="/notes" element={<NotesSaisiePage />} />
        <Route path="/bulletins" element={<BulletinsPage />} />
        <Route path="/parametres" element={<ParametresPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}