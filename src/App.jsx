import { APP_NAME } from './lib/appInfo.js'

export default function App() {
  return (
    <main style={{ padding: 'var(--space-3)', maxWidth: 480 }}>
      <h1>Welcome to {APP_NAME}</h1>
      <div className="card">
        <p>If this is a white rounded card on a cream background, the tokens work.</p>
      </div>
    </main>
  )
}
