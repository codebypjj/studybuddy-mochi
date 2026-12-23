import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient.js'
import { AuthContext } from './authContext.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 1. On first load, ask Supabase whether a saved session exists.
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Could not read session:', error)
      }
      setSession(data?.session ?? null)
      setLoading(false)
    })

    // 2. Afterwards, Supabase tells us whenever the user signs in or out.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password) =>
      supabase.auth.signUp({
        email,
        password,
        // Where a confirmation email link returns to, when confirmation is switched on.
        options: { emailRedirectTo: window.location.origin + window.location.pathname },
      }),
    signOut: () => supabase.auth.signOut(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
