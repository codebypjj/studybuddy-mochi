import { supabase } from '../../lib/supabaseClient.js'
import {
  SESSION_NOT_FOUND_CODE,
  pickSessionFields,
} from './reviewSessionRules.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.
// Sorting and the upcoming/past split happen in the browser (see reviewSessionRules.js).

const SESSION_COLUMNS =
  'id, subject_id, topic_id, title, session_date, start_time, end_time, location, notes, created_at'

// An update or delete that matches no row does NOT fail in Supabase: it just
// changes nothing. We turn that into a real error so it can never look like success.
function sessionNotFoundError() {
  return Object.assign(new Error('Review session not found'), { code: SESSION_NOT_FOUND_CODE })
}

export async function fetchSessions() {
  const { data, error } = await supabase
    .from('review_center_sessions')
    .select(SESSION_COLUMNS)
    .order('session_date', { ascending: true })
    .order('start_time', { ascending: true })

  if (error) throw error
  return data
}

// `fields` comes from normalizeSessionInput(). pickSessionFields drops anything else.
export async function createSession(fields) {
  const { data, error } = await supabase
    .from('review_center_sessions')
    .insert(pickSessionFields(fields))
    .select(SESSION_COLUMNS)
    .single()

  if (error) throw error
  return data
}

export async function updateSession(id, fields) {
  const { data, error } = await supabase
    .from('review_center_sessions')
    .update(pickSessionFields(fields))
    .eq('id', id)
    .select(SESSION_COLUMNS)
    .maybeSingle()

  if (error) throw error
  if (!data) throw sessionNotFoundError()
  return data
}

export async function deleteSession(id) {
  const { data, error } = await supabase
    .from('review_center_sessions')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) throw error
  if (!data || data.length === 0) throw sessionNotFoundError()
}
