import { supabase } from '../../lib/supabaseClient.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.

const SUBJECT_COLUMNS = 'id, name, is_archived, sort_order, created_at'

export async function fetchSubjects() {
  const { data, error } = await supabase
    .from('subjects')
    .select(SUBJECT_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

export async function createSubject(name) {
  const { data, error } = await supabase
    .from('subjects')
    .insert({ name: name.trim() })
    .select(SUBJECT_COLUMNS)
    .single()

  if (error) throw error
  return data
}

// .select().single() makes an update that matched no row (e.g. hidden by RLS)
// fail loudly instead of "succeeding" silently.
export async function renameSubject(id, name) {
  const { data, error } = await supabase
    .from('subjects')
    .update({ name: name.trim() })
    .eq('id', id)
    .select(SUBJECT_COLUMNS)
    .single()

  if (error) throw error
  return data
}

export async function setSubjectArchived(id, isArchived) {
  const { data, error } = await supabase
    .from('subjects')
    .update({ is_archived: isArchived })
    .eq('id', id)
    .select(SUBJECT_COLUMNS)
    .single()

  if (error) throw error
  return data
}
