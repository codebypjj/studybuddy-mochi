import { supabase } from '../../lib/supabaseClient.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.
// planned_date / planned_start / planned_end belong to the Planner milestone,
// so this file never reads or writes them.

const TASK_COLUMNS =
  'id, subject_id, topic_id, title, status, priority, due_date, notes, completed_at, created_at'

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
