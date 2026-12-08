import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Shield,
  Phone,
  Lock,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LogIn,
  Stethoscope,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MalikLogo } from '../components/common/BrandLogo'

export default function AdminLoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, logout } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const loggedUser = await login({ identifier, password })
      if (loggedUser?.role !== 'admin' && loggedUser?.role !== 'doctor') {
        logout()
        setError('Access restricted to Doctors and Administrators. Please use the Patient Login.')
        return
      }
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto flex items-start sm:items-center justify-center p-3 sm:p-6 py-6">
      {/* Blurred Hospital Campus Background */}
      <img
        src="/images/facilities/hospital-exterior.jpg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover object-center scale-105 blur-[6px]"
      />

      {/* Deep Plum-to-Navy Admin Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-br from-[#2B0624]/85 via-[#173C4B]/80 to-[#07262B]/85 backdrop-blur-[2px]"
      />

      {/* Standalone Admin & Doctor Login Card */}
      <div className="relative z-10 w-full max-w-md lg:max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-[28px] shadow-2xl overflow-hidden border border-white/40 my-auto">
        {/* Left Brand Panel (Compact on Mobile, Full on Desktop) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#680858] via-[#4D0742] to-[#173C4B] text-white p-5 sm:p-7 lg:p-9 flex flex-col justify-between">
          <div className="flex flex-col items-start">
            <div className="w-full flex items-center justify-between lg:flex-col lg:items-start gap-3 mb-3 lg:mb-6">
              <div className="bg-white rounded-xl sm:rounded-2xl px-3 py-1.5 sm:px-4 sm:py-2.5 shadow-sm">
                <MalikLogo size="small" />
              </div>

              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-bold text-purple-100 hover:text-white transition-colors lg:order-first lg:mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
                <span className="hidden lg:inline">to Hospital</span>
              </Link>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white/15 text-purple-100 text-[0.65rem] sm:text-[0.7rem] font-bold px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full uppercase tracking-wider mb-2 lg:mb-3">
              <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Restricted Access</span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-tight">
              Doctor &amp; Admin Portal
            </h1>
            <p className="hidden lg:block mt-3 text-sm text-purple-100/90 leading-relaxed">
              Manage online &amp; offline consultation schedules, update patient slot statuses, and control staff &amp; doctor access.
            </p>
          </div>

          <div className="hidden lg:block mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-purple-100">
            <div className="flex items-center gap-2.5">
              <Stethoscope className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Doctors: View &amp; complete consultation slots</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Admin: Full role &amp; access management</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 bg-white flex flex-col justify-center">
          <div className="mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#173C4B]">
              Staff &amp; Admin Sign In
            </h2>
            <p className="text-xs sm:text-sm text-[#6B8A8D] mt-0.5 sm:mt-1">
              Sign in with your authorized Doctor or Administrator credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                Official Email or Phone *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="e.g. admin@maliklifecare.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#680858] focus:ring-2 focus:ring-[#680858]/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#680858] focus:ring-2 focus:ring-[#680858]/15"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-purple w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
            >
              <LogIn className="w-4 h-4 text-white" />
              <span className="text-white">
                {submitting ? 'Verifying...' : 'Sign In to Admin / Doctor Portal'}
              </span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <Link
              to="/login"
              className="inline-flex items-center gap-1 font-bold text-[#007C88] hover:underline"
            >
              <span>Patient Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <span className="text-[#6B8A8D]">
              Malik Life Care Hospital · Krishnagiri
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
