import { supabase } from '../../lib/supabaseClient.js'
import { buildStatusChange, pickEditableFields, TASK_NOT_FOUND_CODE } from './taskRules.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.
// planned_date / planned_start / planned_end belong to the Planner milestone,
// so this file never reads or writes them.

const TASK_COLUMNS =
  'id, subject_id, topic_id, title, status, priority, due_date, notes, completed_at, created_at'

// An update or delete that matches no row does NOT fail in Supabase: it just
// changes nothing. We turn that into a real error so it can never look like success.
function taskNotFoundError() {
  return Object.assign(new Error('Task not found'), { code: TASK_NOT_FOUND_CODE })
}

// Sorting and filtering happen in the browser (see taskRules.js).
export async function fetchTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select(TASK_COLUMNS)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

// `fields` comes from normalizeTaskInput(). status is left out on purpose:
// the database default ('todo') applies to every new task.
export async function createTask(fields) {
  const { data, error } = await supabase
    .from('tasks')
    .insert(fields)
    .select(TASK_COLUMNS)
    .single()

  if (error) throw error
  return data
}

// Edits the six form fields only. Status, completed_at and the planner columns
// are never sent, even if `fields` contained them (see pickEditableFields).
export async function updateTask(id, fields) {
  const { data, error } = await supabase
    .from('tasks')
    .update(pickEditableFields(fields))
    .eq('id', id)
    .select(TASK_COLUMNS)
    .maybeSingle()

  if (error) throw error
  if (!data) throw taskNotFoundError()
  return data
}

// Start, complete and un-complete all go through here. buildStatusChange always
// sends status AND completed_at together, which the database requires.
export async function setTaskStatus(id, status) {
  const { data, error } = await supabase
    .from('tasks')
    .update(buildStatusChange(status))
    .eq('id', id)
    .select(TASK_COLUMNS)
    .maybeSingle()

  if (error) throw error
  if (!data) throw taskNotFoundError()
  return data
}

export async function deleteTask(id) {
  const { data, error } = await supabase.from('tasks').delete().eq('id', id).select('id')

  if (error) throw error
  if (!data || data.length === 0) throw taskNotFoundError()
}
