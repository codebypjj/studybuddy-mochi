import { NavLink, useLocation } from 'react-router-dom'
import { NAV_ITEMS } from '../../app/navItems.js'

export default function BottomNav() {
  const { pathname } = useLocation()
  const bottomItems = NAV_ITEMS.filter((item) => item.bottom)

  // "More" is highlighted whenever we are on a page that is not in the bottom bar.
  const onMoreSection = !bottomItems.some((item) =>
    item.path === '/' ? pathname === '/' : pathname.startsWith(item.path),
  )

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {bottomItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === '/'}
          className={({ isActive }) => `bottom-link${isActive ? ' active' : ''}`}
        >
          <span className="bottom-icon" aria-hidden="true">{item.icon}</span>
          {item.short}
        </NavLink>
      ))}
      <NavLink to="/more" className={`bottom-link${onMoreSection ? ' active' : ''}`}>
        <span className="bottom-icon" aria-hidden="true">⋯</span>
        More
      </NavLink>
    </nav>
  )
}
