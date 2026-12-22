import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MOCK_NOTES_MAX_LENGTH,
  findPreviousExam,
  formatPercent,
  getChange,
  normalizeMockExamInput,
} from './mockExamRules.js'
import { getRecommendation } from './recommendations.js'

const TODAY = '2026-12-22'
const FORM = { subjectId: 's', topicId: '', date: TODAY, score: '40', total: '50', notes: '' }

const result = (score, total) => ({ score, total_possible: total })
const level = (score, total) => getRecommendation(result(score, total)).level

function exam(id, date, score, extra = {}) {
  return {
    id,
    subject_id: 's',
    topic_id: null,
    exam_date: date,
    created_at: `${date}T00:00:00Z`,
    ...result(score, 100),
    ...extra,
  }
}

test('recommendation bands use the exact score', () => {
  assert.equal(level(0, 50), 'review')
  assert.equal(level(79.5, 100), 'review')
  assert.equal(level(79.99, 100), 'review')
  assert.equal(level(80, 100), 'practice')
  assert.equal(level(89.99, 100), 'practice')
  assert.equal(level(90, 100), 'stretch')
  assert.equal(level(50, 50), 'stretch')
})

test('decimal scores on a boundary are not lost to floating point', () => {
  assert.equal(level(0.56, 0.7), 'practice') // exactly 80%
  assert.equal(level(0.63, 0.7), 'stretch') // exactly 90%
})

test('formatPercent cuts to one decimal and never rounds up', () => {
  assert.equal(formatPercent(result(1999, 2500)), '79.9%')
  assert.equal(formatPercent(result(2, 3)), '66.6%')
  assert.equal(formatPercent(result(40, 50)), '80%')
  assert.equal(formatPercent(result(0.57, 1)), '57%')
})

test('comparison uses the previous exam with the same subject and scope', () => {
  const current = exam('now', '2026-12-10', 85)
  const exams = [
    current,
    exam('older', '2026-11-01', 60),
    exam('previous', '2026-12-01', 70),
    exam('later', '2026-12-20', 99),
    exam('other-subject', '2026-12-05', 10, { subject_id: 'x' }),
    exam('topic', '2026-12-05', 10, { topic_id: 't' }),
  ]
  assert.equal(findPreviousExam(current, exams).id, 'previous')
  assert.equal(findPreviousExam(exam('t2', '2026-12-09', 50, { topic_id: 't' }), exams).id, 'topic')
  assert.equal(findPreviousExam(exams[1], exams), null)
})

test('two exams on one day are ordered by when they were entered', () => {
  const first = exam('a', '2026-12-10', 60, { created_at: '2026-12-10T01:00:00Z' })
  const second = exam('b', '2026-12-10', 70, { created_at: '2026-12-10T02:00:00Z' })
  assert.equal(findPreviousExam(second, [first, second]).id, 'a')
  assert.equal(findPreviousExam(first, [first, second]), null)
})

test('getChange matches the percentages shown on screen', () => {
  assert.equal(getChange(result(80, 100), result(1999, 2500)), 0.1)
  assert.equal(getChange(result(70, 100), result(85, 100)), -15)
  assert.equal(getChange(result(70, 100), null), null)
})

test('normalizeMockExamInput builds database columns', () => {
  assert.deepEqual(normalizeMockExamInput({ ...FORM, notes: '  hard  ' }, TODAY).value, {
    subject_id: 's',
    topic_id: null,
    exam_date: TODAY,
    score: 40,
    total_possible: 50,
    notes: 'hard',
  })
  assert.ok(normalizeMockExamInput({ ...FORM, score: '0' }, TODAY).value)
  assert.ok(normalizeMockExamInput({ ...FORM, score: '50' }, TODAY).value)
})

test('normalizeMockExamInput rejects bad input with a message', () => {
  const bad = [
    { subjectId: '' },
    { date: '' },
    { date: '2026-02-30' },
    { date: '2026-12-23' },
    { score: '' },
    { score: '-1' },
    { score: '1.234' },
    { score: '51' },
    { total: '0', score: '0' },
    { total: '100000' },
    { total: 'abc' },
    { notes: 'x'.repeat(MOCK_NOTES_MAX_LENGTH + 1) },
  ]
  for (const change of bad) {
    const { error, value } = normalizeMockExamInput({ ...FORM, ...change }, TODAY)
    assert.ok(error, JSON.stringify(change))
    assert.equal(value, undefined)
  }
})
