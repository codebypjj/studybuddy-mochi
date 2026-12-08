import { useState } from 'react'
import { APP_NAME } from './lib/appInfo.js'
import Card from './components/ui/Card.jsx'
import Button from './components/ui/Button.jsx'
import ProgressBar from './components/ui/ProgressBar.jsx'

// TEMPORARY test page: it will be replaced by the real layout in the next milestone.
export default function App() {
  const [progress, setProgress] = useState(30)

  return (
    <main style={{ padding: 'var(--space-3)', maxWidth: 480 }}>
      <h1>Welcome to {APP_NAME}</h1>
      <Card>
        <ProgressBar value={progress} label="Task progress" />
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)' }}>
          <Button onClick={() => setProgress(progress + 10)}>Add 10%</Button>
          <Button variant="soft" onClick={() => setProgress(0)}>Reset</Button>
        </div>
      </Card>
    </main>
  )
}
