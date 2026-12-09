import Button from '../components/ui/Button.jsx'
import { useAuth } from '../features/auth/useAuth.js'

export default function SettingsPage() {
  const { user, signOut } = useAuth()

  return (
    <div>
      <h1>Settings</h1>
      <p className="muted">Signed in as {user?.email}</p>
      <Button variant="soft" onClick={signOut}>
        Sign out
      </Button>
    </div>
  )
}
