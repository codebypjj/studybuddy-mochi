import { supabase } from '../../lib/supabaseClient.js'
import {
  MOCK_EXAM_NOT_FOUND_CODE,
  MOCK_EXAM_SAVED_NOT_LOADED_CODE,
} from './mockExamRules.js'

// Each function throws on failure, so callers decide how to show the error.
// user_id is never sent: the database fills it in from the signed-in user.
// Percentages and recommendations are computed in the browser (see mockExamRules.js).

const EXAM_COLUMNS =
  'id, subject_id, topic_id, exam_date, score, total_possible, notes, created_at, mock_exam_incorrect_topics(topic_id)'

// Turns the nested rows into a plain list of topic ids.
function toExam({ mock_exam_incorrect_topics: rows, ...exam }) {
  return { ...exam, incorrect_topic_ids: rows.map((row) => row.topic_id) }
}

export async function fetchMockExams() {
  const { data, error } = await supabase
    .from('mock_exams')
    .select(EXAM_COLUMNS)
    .order('exam_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map(toExam)
}

// `fields` comes from normalizeMockExamInput(). The database function saves the exam
// and its incorrect topics in one transaction: both are saved, or neither is.
export async function createMockExam(fields, incorrectTopicIds = []) {
  const { data: id, error } = await supabase.rpc('create_mock_exam', {
    p_subject_id: fields.subject_id,
    p_topic_id: fields.topic_id,
    p_exam_date: fields.exam_date,
    p_score: fields.score,
    p_total_possible: fields.total_possible,
    p_notes: fields.notes,
    p_incorrect_topic_ids: [...new Set(incorrectTopicIds)], // a repeat would fail the save
  })
  if (error) throw error

  // The function returns only the new id, so read the saved row back.
  const { data, error: loadError } = await supabase
    .from('mock_exams')
    .select(EXAM_COLUMNS)
    .eq('id', id)
    .single()

  // The exam IS saved at this point. The caller must reload, not save again.
  if (loadError) {
    throw Object.assign(new Error('Mock exam saved but could not be loaded'), {
      code: MOCK_EXAM_SAVED_NOT_LOADED_CODE,
      cause: loadError,
    })
  }
  return toExam(data)
}

// The database removes the exam's incorrect topics with it (on delete cascade).
export async function deleteMockExam(id) {
  const { data, error } = await supabase.from('mock_exams').delete().eq('id', id).select('id')

  if (error) throw error
  if (!data || data.length === 0) {
    throw Object.assign(new Error('Mock exam not found'), { code: MOCK_EXAM_NOT_FOUND_CODE })
  }
}
