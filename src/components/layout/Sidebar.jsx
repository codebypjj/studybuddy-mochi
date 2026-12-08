import { NavLink } from 'react-router-dom'
import { APP_NAME } from '../../lib/appInfo.js'
import { NAV_ITEMS } from '../../app/navItems.js'

export default function Sidebar() {
  return (
    <nav className="sidebar" aria-label="Main navigation">
      <div className="brand">🐰 {APP_NAME}</div>
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === '/'}
          className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        >
          <span aria-hidden="true">{item.icon}</span> {item.label}
        </NavLink>
      ))}
    </nav>
  )
}
