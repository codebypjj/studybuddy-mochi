import { Link } from 'react-router-dom'
import { NAV_ITEMS } from '../app/navItems.js'
import Card from '../components/ui/Card.jsx'

export default function MorePage() {
  const moreItems = NAV_ITEMS.filter((item) => !item.bottom)

  return (
    <div>
      <h1>More</h1>
      <div style={{ display: 'grid', gap: 'var(--space-2)' }}>
        {moreItems.map((item) => (
          <Link key={item.path} to={item.path} style={{ textDecoration: 'none', color: 'inherit' }}>
            <Card>
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
