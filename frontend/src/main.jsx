import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Session, Profile } from './pages/Account'
import { Board, Calendar, Analytics } from './pages/Planning'
import Dashboard from './pages/Dashboard'
import Tasks from './pages/Tasks'
import { Activity } from './components/Reports'
import './styles.css'

const Router = location.protocol === 'file:' ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <Router>
    <Routes>
      <Route element={<Session />}>
        <Route path="login" element={null}/>
        <Route path="signup" element={null}/>
        <Route path="profile" element={<Profile/>}/>
        <Route path="board" element={<Board/>}/>
        <Route path="calendar" element={<Calendar/>}/>
        <Route index element={<Dashboard />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="activity" element={<Activity />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  </Router>
)

