import { Outlet } from 'react-router-dom'
import { APP_NAME } from '../../lib/appInfo.js'
import Sidebar from './Sidebar.jsx'
import BottomNav from './BottomNav.jsx'
import './layout.css'

export default function AppLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <header className="app-header">🐰 {APP_NAME}</header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  )
}
