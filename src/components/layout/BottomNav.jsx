import { NavLink, useLocation } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'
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
      {bottomItems.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `bottom-link${isActive ? ' active' : ''}`}
          >
            <Icon size={22} aria-hidden="true" />
            {item.short}
          </NavLink>
        )
      })}
      <NavLink to="/more" className={`bottom-link${onMoreSection ? ' active' : ''}`}>
        <Ellipsis size={22} aria-hidden="true" />
        More
      </NavLink>
    </nav>
  )
}
