// Single source of truth for navigation. `bottom: true` = shown in the phone bottom bar.
export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', short: 'Home', icon: '🏠', bottom: true },
  { path: '/subjects', label: 'Subjects & Topics', icon: '📚' },
  { path: '/tasks', label: 'My Tasks', short: 'Tasks', icon: '✅', bottom: true },
  { path: '/planner', label: 'Study Planner', short: 'Planner', icon: '🗓️', bottom: true },
  { path: '/review-center', label: 'Review Center Schedule', icon: '🏫' },
  { path: '/tracker', label: 'Study Tracker', short: 'Tracker', icon: '⏱️', bottom: true },
  { path: '/mock-exams', label: 'Mock Exams', icon: '📝' },
  { path: '/analytics', label: 'Progress & Analytics', icon: '📈' },
  { path: '/notifications', label: 'Notifications', icon: '🔔' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
]
