import { NavLink } from 'react-router-dom'
import { APP_NAME } from '../../lib/appInfo.js'
import { NAV_ITEMS } from '../../app/navItems.js'
import Mascot from '../mascot/Mascot.jsx'

export default function Sidebar() {
  return (
    <nav className="sidebar" aria-label="Main navigation">
      <div className="brand">
        <Mascot size={44} title="" />
        <span>{APP_NAME}</span>
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <Icon size={20} aria-hidden="true" />
            {item.label}
          </NavLink>
        )
      })}
    </nav>
  )
}
