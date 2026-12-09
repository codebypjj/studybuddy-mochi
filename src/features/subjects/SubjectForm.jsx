import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'

export default function SubjectForm({ onCreate }) {
  const [name, setName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setErrorMessage('Please enter a subject name.')
      return
    }

    setSaving(true)
    try {
      await onCreate(trimmedName)
      setName('')
    } catch (err) {
      console.error('Could not create subject:', err)
      // 23505 = unique violation: she already has a subject with this name.
      setErrorMessage(
        err.code === '23505'
          ? 'You already have a subject with that name (it may be archived).'
          : 'Could not save the subject. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <label className="field">
        New subject
        <input
          type="text"
          value={name}
          maxLength={100}
          placeholder="e.g. Auditing"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <Button type="submit" disabled={saving}>
        {saving ? 'Adding...' : 'Add subject'}
      </Button>
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  )
}

