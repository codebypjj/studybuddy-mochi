import {
  House,
  BookOpen,
  ListChecks,
  CalendarDays,
  School,
  Timer,
  NotebookPen,
  TrendingUp,
  Bell,
  Settings,
} from 'lucide-react'

// Single source of truth for navigation. `bottom: true` = shown in the phone bottom bar.
export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', short: 'Home', icon: House, bottom: true },
  { path: '/subjects', label: 'Subjects & Topics', icon: BookOpen },
  { path: '/tasks', label: 'My Tasks', short: 'Tasks', icon: ListChecks, bottom: true },
  { path: '/planner', label: 'Planner', short: 'Planner', icon: CalendarDays, bottom: true },
  { path: '/review-center', label: 'Review Center Schedule', icon: School },
  { path: '/tracker', label: 'Study Tracker', short: 'Tracker', icon: Timer, bottom: true },
  { path: '/mock-exams', label: 'Mock Exams', icon: NotebookPen },
  { path: '/analytics', label: 'Progress & Analytics', icon: TrendingUp },
  { path: '/notifications', label: 'Notifications', icon: Bell },
  { path: '/settings', label: 'Settings', icon: Settings },
]
