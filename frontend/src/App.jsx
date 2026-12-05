import { Routes, Route } from 'react-router-dom'
import Layout from './components/layout/Layout'
import HomePage from './pages/HomePage'
import AboutPage from './pages/AboutPage'
import DepartmentsPage from './pages/DepartmentsPage'
import DepartmentDetailPage from './pages/DepartmentDetailPage'
import DoctorsPage from './pages/DoctorsPage'
import FacilitiesPage from './pages/FacilitiesPage'
import LabDiagnosticsPage from './pages/LabDiagnosticsPage'
import BlogPage from './pages/BlogPage'
import GalleryPage from './pages/GalleryPage'
import ContactPage from './pages/ContactPage'
import TestimonialsPage from './pages/TestimonialsPage'
import VideoStoryPage from './pages/VideoStoryPage'
import BookAppointmentPage from './pages/BookAppointmentPage'
import LoginPage from './pages/LoginPage'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import RequireAuth from './components/common/RequireAuth'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="departments/:slug" element={<DepartmentDetailPage />} />
        <Route path="doctors" element={<DoctorsPage />} />
        <Route path="facilities" element={<FacilitiesPage />} />
        <Route path="lab-diagnostics" element={<LabDiagnosticsPage />} />
        <Route
          path="book-appointment"
          element={
            <RequireAuth>
              <BookAppointmentPage />
            </RequireAuth>
          }
        />
        <Route
          path="admin"
          element={
            <RequireAuth allowedRoles={['admin', 'doctor']} redirectTo="/admin/login">
              <AdminDashboardPage />
            </RequireAuth>
          }
        />
        <Route path="testimonials" element={<TestimonialsPage />} />
        <Route path="testimonials/:videoSlug" element={<VideoStoryPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="contact" element={<ContactPage />} />
      </Route>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/admin/login" element={<AdminLoginPage />} />
    </Routes>
  )
}
