import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { APP_NAME } from '../../lib/appInfo.js'
import Mascot from '../../components/mascot/Mascot.jsx'
import Button from '../../components/ui/Button.jsx'
import { useAuth } from './useAuth.js'
import './auth.css'

// Keep in step with Supabase > Authentication > minimum password length.
const MIN_PASSWORD_LENGTH = 10

const ERROR_MESSAGES = {
  invalid_credentials: 'That email or password is not correct.',
  email_not_confirmed: 'Please confirm your email first, using the link we sent you.',
  signup_disabled: 'New accounts are closed right now. Ask for registration to be opened.',
  user_already_exists: 'That email already has an account. Try signing in.',
  weak_password: 'Please choose a stronger password.',
  email_address_invalid: 'That email address was not accepted.',
  email_address_not_authorized: 'The confirmation email could not be sent to that address.',
  over_email_send_rate_limit: 'Too many emails were sent. Please try again in an hour.',
}

export default function LoginPage() {
  const { session, signIn, signUp } = useAuth()
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in? Go straight to the app.
  if (session) {
    return <Navigate to="/" replace />
  }

  function switchMode() {
    setCreating((current) => !current)
    setPassword('')
    setRepeat('')
    setErrorMessage('')
    setNotice('')
  }

  function findProblem() {
    if (!email.trim() || !password) return 'Please enter your email and password.'
    if (!creating) return ''
    if (password.length < MIN_PASSWORD_LENGTH) {
      return `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`
    }
    if (password !== repeat) return 'The two passwords do not match.'
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setNotice('')
    const problem = findProblem()
    setErrorMessage(problem)
    if (problem) return

    setSubmitting(true)
    const { data, error } = await (creating ? signUp : signIn)(email.trim(), password)
    setSubmitting(false)

    if (error) {
      console.error('Authentication failed:', error)
      setErrorMessage(
        ERROR_MESSAGES[error.code] ??
          'Something went wrong. Please check your connection and try again.',
      )
    } else if (creating && !data.session) {
      // Email confirmation is on: the account is not usable until the link is opened.
      switchMode()
      setNotice('Check your email for a confirmation link, then sign in.')
    }
    // With a session, AuthProvider updates and the redirect above takes over.
  }

  return (
    <div className="login-page">
      <div className="login-box">
        <Mascot size={96} title="" />
        <h1>{APP_NAME}</h1>
        <p className="muted">{creating ? 'Create your account.' : 'Sign in to continue.'}</p>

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
              autoComplete={creating ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {creating && (
            <label className="field">
              Repeat password
              <input
                type="password"
                autoComplete="new-password"
                value={repeat}
                onChange={(e) => setRepeat(e.target.value)}
              />
            </label>
          )}
          {errorMessage && (
            <p className="form-error" role="alert">
              {errorMessage}
            </p>
          )}
          {notice && (
            <p className="muted" role="status">
              {notice}
            </p>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Please wait...' : creating ? 'Create account' : 'Sign in'}
          </Button>
          <Button variant="soft" onClick={switchMode} disabled={submitting}>
            {creating ? 'I already have an account' : 'Create an account'}
          </Button>
        </form>
      </div>
    </div>
  )
}
