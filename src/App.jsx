import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import AuthProvider from './features/auth/AuthProvider.jsx'
import ProtectedRoute from './features/auth/ProtectedRoute.jsx'
import LoginPage from './features/auth/LoginPage.jsx'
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
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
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
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  )
}
