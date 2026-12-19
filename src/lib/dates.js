// Date helpers for "date only" values such as due dates ("2026-12-13").
//
// Why this file exists: new Date('2026-12-13') is parsed as UTC midnight, which
// shows up as the PREVIOUS day in timezones behind UTC. So we never hand
// date-only strings to new Date(). Instead we read the numbers out of the string
// and do plain calendar arithmetic. Date.UTC is used only as a calculator for
// whole days (it has no daylight-saving or timezone effects).

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatDateParts(year, month, day) {
  return `${year}-${pad(month)}-${pad(day)}`
}

// Reads "YYYY-MM-DD" and returns { year, month, day }, or null if it is not a real date.
function parseDateOnly(dateString) {
  const match = DATE_ONLY.exec(dateString ?? '')
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  // Round trip: "2026-02-30" would silently become March 2nd, so reject it.
  const check = new Date(Date.UTC(year, month - 1, day))
  const isRealDate =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day

  return isRealDate ? { year, month, day } : null
}

// Whole days since 1970-01-01 for a date-only string.
function toDayNumber(dateString) {
  const parts = parseDateOnly(dateString)
  if (!parts) {
    throw new Error(`Invalid date (expected a real YYYY-MM-DD date): ${dateString}`)
  }
  return Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY
}

export function isValidDateString(dateString) {
  return parseDateOnly(dateString) !== null
}

// Today's calendar date on THIS device, as "YYYY-MM-DD".
// Uses the browser's local date parts (not toISOString, which is UTC).
// `now` can be passed in so tests do not depend on the real clock.
export function todayLocal(now = new Date()) {
  return formatDateParts(now.getFullYear(), now.getMonth() + 1, now.getDate())
}

// Whole days from one date to another. Positive when toDate is later.
export function daysBetween(fromDate, toDate) {
  return toDayNumber(toDate) - toDayNumber(fromDate)
}

// A new date-only string `days` after (or before, if negative) the given one.
export function addDays(dateString, days) {
  const moved = new Date((toDayNumber(dateString) + days) * MS_PER_DAY)
  return formatDateParts(moved.getUTCFullYear(), moved.getUTCMonth() + 1, moved.getUTCDate())
}

// Friendly text such as "Sun, Dec 13". Adds the year when it is not the current year.
export function formatDateShort(dateString, today = todayLocal(), locale) {
  const parts = parseDateOnly(dateString)
  if (!parts) return dateString

  // Built from numbers in LOCAL time, so the day never shifts.
  const localDate = new Date(parts.year, parts.month - 1, parts.day)
  const sameYear = String(parts.year) === today.slice(0, 4)

  return localDate.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

// Monday of the week that contains the given date. Weeks start on Monday.
// Day 0 (1970-01-01) was a Thursday, so "days since Monday" is (dayNumber + 3) mod 7.
export function startOfWeek(dateString) {
  const dayNumber = toDayNumber(dateString)
  const daysSinceMonday = (((dayNumber + 3) % 7) + 7) % 7
  return addDays(dateString, -daysSinceMonday)
}
