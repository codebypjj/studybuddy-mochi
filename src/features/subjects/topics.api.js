import { supabase } from '../../lib/supabaseClient.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.

const TOPIC_COLUMNS = 'id, subject_id, name, is_completed, is_archived, created_at'

// One request for ALL of her topics; the page groups them by subject.
export async function fetchTopics() {
  const { data, error } = await supabase
    .from('topics')
    .select(TOPIC_COLUMNS)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
}

export async function createTopic(subjectId, name) {
  const { data, error } = await supabase
    .from('topics')
    .insert({ subject_id: subjectId, name: name.trim() })
    .select(TOPIC_COLUMNS)
    .single()

  if (error) throw error
  return data
}

// .select().single() makes an update that matched no row fail loudly.
export async function setTopicCompleted(id, isCompleted) {
  const { data, error } = await supabase
    .from('topics')
    .update({ is_completed: isCompleted })
    .eq('id', id)
    .select(TOPIC_COLUMNS)
    .single()

  if (error) throw error
  return data
}

export async function setTopicArchived(id, isArchived) {
  const { data, error } = await supabase
    .from('topics')
    .update({ is_archived: isArchived })
    .eq('id', id)
    .select(TOPIC_COLUMNS)
    .single()

  if (error) throw error
  return data
}
