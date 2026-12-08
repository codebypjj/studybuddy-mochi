import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import SubjectsPage from './pages/SubjectsPage.jsx'
import TasksPage from './pages/TasksPage.jsx'
import PlannerPage from './pages/PlannerPage.jsx'
import ReviewCenterPage from './pages/ReviewCenterPage.jsx'
import TrackerPage from './pages/TrackerPage.jsx'
import MockExamsPage from './pages/MockExamsPage.jsx'
import AnalyticsPage from './pages/AnalyticsPage.jsx'
import NotificationsPage from './pages/NotificationsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import MorePage from './pages/MorePage.jsx'

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="subjects" element={<SubjectsPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="planner" element={<PlannerPage />} />
          <Route path="review-center" element={<ReviewCenterPage />} />
          <Route path="tracker" element={<TrackerPage />} />
          <Route path="mock-exams" element={<MockExamsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
