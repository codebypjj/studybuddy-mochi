import { Link } from 'react-router-dom'
import { NAV_ITEMS } from '../app/navItems.js'

export default function MorePage() {
  const moreItems = NAV_ITEMS.filter((item) => !item.bottom)

  return (
    <div>
      <h1>More</h1>
      <div className="more-list">
        {moreItems.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.path} to={item.path} className="more-link">
              <Icon size={22} aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
