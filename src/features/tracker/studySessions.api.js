import { supabase } from '../../lib/supabaseClient.js'
import {
  STUDY_SESSION_CHANGED_CODE,
  STUDY_SESSION_NOT_FOUND_CODE,
} from './timerRules.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.
// Callers pass rows built by timerRules.js (buildStart, buildPause, and so on), which
// already satisfy the database rules. Time is never computed here.

const SESSION_COLUMNS =
  'id, subject_id, topic_id, source, status, started_at, resumed_at, ended_at, accumulated_seconds, notes, created_at'

// Postgres code for a unique-index violation (only one unfinished session per user).
const UNIQUE_VIOLATION = '23505'

function notFoundError() {
  return Object.assign(new Error('Study session not found'), {
    code: STUDY_SESSION_NOT_FOUND_CODE,
  })
}

function changedError() {
  return Object.assign(new Error('Study session changed on another device'), {
    code: STUDY_SESSION_CHANGED_CODE,
  })
}

export async function fetchStudySessions() {
  const { data, error } = await supabase
    .from('study_sessions')
    .select(SESSION_COLUMNS)
    .order('started_at', { ascending: false })

  if (error) throw error
  return data
}

// `row` comes from buildStart(). A second unfinished session is rejected by the
// database, which means another device already started one.
export async function startSession(row) {
  const { data, error } = await supabase
    .from('study_sessions')
    .insert(row)
    .select(SESSION_COLUMNS)
    .single()

  if (error) {
    if (error.code === UNIQUE_VIOLATION) throw changedError()
    throw error
  }
  return data
}

// Applies `value` only if the row still matches `guard` (what the screen believed).
// If nothing matched, one extra lookup tells "deleted" apart from "changed elsewhere".
async function changeUnfinished(id, value, guard) {
  let query = supabase.from('study_sessions').update(value).eq('id', id)
  for (const [column, expected] of Object.entries(guard)) {
    query = query.eq(column, expected)
  }

  const { data, error } = await query.select(SESSION_COLUMNS).maybeSingle()
  if (error) throw error
  if (data) return data

  const { data: current, error: lookupError } = await supabase
    .from('study_sessions')
    .select('id')
    .eq('id', id)
    .maybeSingle()
  if (lookupError) throw lookupError
  throw current ? changedError() : notFoundError()
}

// `change` is the { value, guard } object returned by buildPause, buildResume or buildStop.
export function pauseSession(id, change) {
  return changeUnfinished(id, change.value, change.guard)
}

export function resumeSession(id, change) {
  return changeUnfinished(id, change.value, change.guard)
}

export function stopSession(id, change) {
  return changeUnfinished(id, change.value, change.guard)
}

// `row` comes from normalizeManualInput().
export async function createManualSession(row) {
  const { data, error } = await supabase
    .from('study_sessions')
    .insert(row)
    .select(SESSION_COLUMNS)
    .single()

  if (error) throw error
  return data
}

export async function deleteStudySession(id) {
  const { data, error } = await supabase
    .from('study_sessions')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) throw error
  if (!data || data.length === 0) throw notFoundError()
}
