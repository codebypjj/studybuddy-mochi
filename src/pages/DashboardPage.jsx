import Mascot from '../components/mascot/Mascot.jsx'
import { MASCOT_NAME } from '../lib/appInfo.js'

export default function DashboardPage() {
  return (
    <div>
      <h1>Dashboard</h1>
      <div className="mascot-greeting">
        <Mascot size={72} />
        <p className="muted">{MASCOT_NAME} is here whenever you are ready to study.</p>
      </div>
    </div>
  )
}
