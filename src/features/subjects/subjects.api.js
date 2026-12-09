import { supabase } from '../../lib/supabaseClient.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.

export async function fetchSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select('id, name, is_archived, sort_order, created_at')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

export async function createSubject(name) {
  const { data, error } = await supabase
    .from('subjects')
    .insert({ name: name.trim() })
    .select('id, name, is_archived, sort_order, created_at')
    .single()

  if (error) throw error
  return data
}
