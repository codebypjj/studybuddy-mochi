import { isValidDateString } from '../../lib/dates.js'
import { normalizeTime } from '../tasks/plannerRules.js'

// Pure rules for the study timer. Elapsed time is ALWAYS computed from saved
// timestamps, never by counting interval ticks, so a sleeping tab, a refresh or a
// second device can never drift. The database enforces the same rules (see the
// study_sessions constraints), and these functions build only rows that satisfy them.
//
// Clock rules: a timestamp we write is never earlier than one already on the row,
// and negative durations are clamped to zero.
// A session counts toward the day it started, even if it runs past midnight.

export const STUDY_SESSION_CHANGED_CODE = 'STUDY_SESSION_CHANGED'
export const STUDY_SESSION_NOT_FOUND_CODE = 'STUDY_SESSION_NOT_FOUND'
export const STUDY_NOTES_MAX_LENGTH = 1000

// When an unfinished session looks forgotten, the app asks what to do with it.
export const RUNNING_STALE_AFTER_SECONDS = 4 * 60 * 60
export const PAUSED_STALE_AFTER_SECONDS = 12 * 60 * 60

const NOT_RUNNING = 'This session is not running.'
const NOT_PAUSED = 'This session is not paused.'
const ALREADY_FINISHED = 'This session has already finished.'
const BAD_ROW = 'This session has missing times, so it cannot be changed here.'

function pad(value) {
  return String(value).padStart(2, '0')
}

function parseMs(value) {
  if (!value) return null
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? null : ms
}

function toIso(ms) {
  return new Date(ms).toISOString()
}

function wholeSecondsBetween(fromMs, toMs) {
  return Math.max(0, Math.floor((toMs - fromMs) / 1000))
}

export function isUnfinished(session) {
  return session.status === 'running' || session.status === 'paused'
}

export function findUnfinished(sessions) {
  return sessions.find(isUnfinished) ?? null
}

// Seconds studied so far. Only a running session adds time since it was last resumed.
export function getElapsedSeconds(session, nowMs) {
  const base = Math.max(0, session.accumulated_seconds ?? 0)
  if (session.status !== 'running') return base
  const resumed = parseMs(session.resumed_at)
  if (resumed === null) return base
  return base + wholeSecondsBetween(resumed, nowMs)
}

function latestTimestampMs(session) {
  const times = [session.started_at, session.resumed_at, session.ended_at]
    .map(parseMs)
    .filter((time) => time !== null)
  return times.length > 0 ? Math.max(...times) : -Infinity
}

// "Now", but never earlier than a time already saved on the row (a device clock that
// is behind must not produce an end before a start).
export function safeNowMs(session, nowMs) {
  return Math.max(nowMs, latestTimestampMs(session))
}

// A new running session. Returns { value } (the row to insert) or { error }.
export function buildStart(subjectId, topicId, nowMs) {
  if (!subjectId) return { error: 'Please choose a subject.' }
  const stamp = toIso(nowMs)
  return {
    value: {
      subject_id: subjectId,
      topic_id: topicId || null,
      source: 'timer',
      status: 'running',
      started_at: stamp,
      resumed_at: stamp,
      accumulated_seconds: 0,
    },
  }
}

// Each build function below returns { value, guard } or { error }.
// value = the columns to write. guard = what the row must STILL look like for the
// write to apply, so a change made on another device is never silently overwritten.

export function buildPause(session, nowMs) {
  if (session.status !== 'running') return { error: NOT_RUNNING }
  const resumed = parseMs(session.resumed_at)
  if (resumed === null) return { error: BAD_ROW }

  const now = safeNowMs(session, nowMs)
  return {
    value: {
      status: 'paused',
      resumed_at: null,
      accumulated_seconds: session.accumulated_seconds + wholeSecondsBetween(resumed, now),
    },
    guard: { status: 'running', resumed_at: session.resumed_at },
  }
}

export function buildResume(session, nowMs) {
  if (session.status !== 'paused') return { error: NOT_PAUSED }

  return {
    value: { status: 'running', resumed_at: toIso(safeNowMs(session, nowMs)) },
    guard: { status: 'paused', accumulated_seconds: session.accumulated_seconds },
  }
}

// Stops a running or paused session. endMs is optional (default: now) and lets her
// choose when a forgotten session really ended. It must not be in the future, and it
// must not be before the last resume (running) or the start (paused).
export function buildStop(session, nowMs, endMs) {
  if (!isUnfinished(session)) return { error: ALREADY_FINISHED }

  const upper = safeNowMs(session, nowMs)
  const end = endMs === undefined ? upper : endMs
  if (typeof end !== 'number' || Number.isNaN(end)) {
    return { error: 'Please enter a valid end time.' }
  }
  if (end > upper) return { error: "The end time can't be in the future." }

  if (session.status === 'running') {
    const resumed = parseMs(session.resumed_at)
    if (resumed === null) return { error: BAD_ROW }
    if (end < resumed) {
      return { error: "The end time can't be before the session was last resumed." }
    }
    return {
      value: {
        status: 'completed',
        resumed_at: null,
        ended_at: toIso(end),
        accumulated_seconds: session.accumulated_seconds + wholeSecondsBetween(resumed, end),
      },
      guard: { status: 'running', resumed_at: session.resumed_at },
    }
  }

  // Paused: the table has no pause time, so the earliest allowed end is the start.
  const started = parseMs(session.started_at)
  if (started !== null && end < started) {
    return { error: "The end time can't be before the session started." }
  }
  return {
    value: {
      status: 'completed',
      resumed_at: null,
      ended_at: toIso(end),
      accumulated_seconds: session.accumulated_seconds,
    },
    guard: { status: 'paused', accumulated_seconds: session.accumulated_seconds },
  }
}

// True when an unfinished session looks forgotten and the app should ask about it.
export function needsAttention(session, nowMs) {
  if (session.status === 'running') {
    const resumed = parseMs(session.resumed_at)
    return resumed !== null && wholeSecondsBetween(resumed, nowMs) >= RUNNING_STALE_AFTER_SECONDS
  }
  if (session.status === 'paused') {
    const started = parseMs(session.started_at)
    return started !== null && wholeSecondsBetween(started, nowMs) >= PAUSED_STALE_AFTER_SECONDS
  }
  return false
}

// Local date + "HH:MM" to milliseconds, using the device's own calendar and time zone.
function localMs(dateString, time) {
  const [year, month, day] = dateString.split('-').map(Number)
  const [hour, minute] = time.split(':').map(Number)
  return new Date(year, month - 1, day, hour, minute).getTime()
}

// A study session she did earlier, typed in by hand. Returns { value } or { error }.
// The database requires manual entries to be completed and longer than 0 seconds.
export function normalizeManualInput(form, nowMs) {
  if (!form.subjectId) return { error: 'Please choose a subject.' }

  const date = form.date ?? ''
  if (!date) return { error: 'Please pick a date.' }
  if (!isValidDateString(date)) return { error: 'Please enter a valid date.' }

  if (!form.start || !form.end) return { error: 'Please enter a start and an end time.' }
  const startTime = normalizeTime(form.start)
  const endTime = normalizeTime(form.end)
  if (!startTime || !endTime) return { error: 'Please enter valid times.' }
  if (endTime <= startTime) return { error: 'The end time must be after the start time.' }

  const startMs = localMs(date, startTime)
  const endMs = localMs(date, endTime)
  if (endMs > nowMs) return { error: "A study session can't end in the future." }

  const seconds = Math.floor((endMs - startMs) / 1000)
  if (seconds <= 0) return { error: 'The end time must be after the start time.' }

  const notes = (form.notes ?? '').trim()
  if (notes.length > STUDY_NOTES_MAX_LENGTH) {
    return { error: `The notes must be ${STUDY_NOTES_MAX_LENGTH} characters or fewer.` }
  }

  return {
    value: {
      subject_id: form.subjectId,
      topic_id: form.topicId || null,
      source: 'manual',
      status: 'completed',
      started_at: toIso(startMs),
      resumed_at: null,
      ended_at: toIso(endMs),
      accumulated_seconds: seconds,
      notes: notes || null,
    },
  }
}

// "01:05:09" for the live timer. Hours are not capped.
export function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}`
}

// "1h 05m", "12m" or "45s" for history and totals.
export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  if (seconds < 60) return `${seconds}s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours === 0 ? `${minutes}m` : `${hours}h ${pad(minutes)}m`
}
