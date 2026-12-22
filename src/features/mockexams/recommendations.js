import { isAtLeast } from './mockExamRules.js'

// Rule-based next steps for ONE exam result. These are initial product rules, not
// validated mastery standards, so the wording never claims that anything is mastered.

const REVIEW = {
  level: 'review',
  title: 'Review before moving on',
  actions: [
    'Review the lesson',
    'Revisit the topic',
    'Study the items you got wrong',
    'Schedule another assessment',
  ],
}

const PRACTICE = {
  level: 'practice',
  title: 'Keep practising',
  actions: ['Keep practising', 'Focus on your mistakes'],
}

const STRETCH = {
  level: 'stretch',
  title: 'Try something harder',
  actions: ['Try harder questions', 'Plan a retention check for later'],
}

export function getRecommendation(exam) {
  if (isAtLeast(exam, 90)) return STRETCH
  if (isAtLeast(exam, 80)) return PRACTICE
  return REVIEW
}
