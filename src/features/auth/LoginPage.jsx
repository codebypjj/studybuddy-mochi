import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { APP_NAME } from '../../lib/appInfo.js'
import Mascot from '../../components/mascot/Mascot.jsx'
import Button from '../../components/ui/Button.jsx'
import { useAuth } from './useAuth.js'
import './auth.css'

// Accounts are created by the administrator, so this page only signs people in.
const ERROR_MESSAGES = {
  invalid_credentials: 'That email or password is not correct.',
  email_not_confirmed: 'This account is not ready yet. Please message the person who invited you.',
}

export default function LoginPage() {
  const { session, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in? Go straight to the app.
  if (session) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!email.trim() || !password) {
      setErrorMessage('Please enter your email and password.')
      return
    }

    setErrorMessage('')
    setSubmitting(true)
    const { error } = await signIn(email.trim(), password)
    setSubmitting(false)

    if (error) {
      console.error('Sign-in failed:', error)
      setErrorMessage(
        ERROR_MESSAGES[error.code] ??
          'Could not sign in. Please check your connection and try again.',
      )
    }
    // With a session, AuthProvider updates and the redirect above takes over.
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <Mascot size={96} title="" />
        <h1>{APP_NAME}</h1>
        <p className="muted login-intro">
          Welcome. Sign in with the email and password you were given.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="field">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {errorMessage && (
            <p className="form-error" role="alert">
              {errorMessage}
            </p>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <p className="muted login-help">Can&apos;t sign in? Message the person who invited you.</p>
      </div>
    </div>
  )
}
