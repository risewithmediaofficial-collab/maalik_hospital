import { useState } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import {
  LogIn,
  UserPlus,
  Phone,
  Mail,
  Lock,
  User,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Calendar,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MalikLogo } from '../components/common/BrandLogo'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [identifier, setIdentifier] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const requestedFrom = location.state?.from

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      let loggedUser
      if (mode === 'login') {
        loggedUser = await login({ identifier, password })
      } else {
        loggedUser = await register({ name, phone, email, password })
      }
      const isStaffPortal =
        loggedUser?.role === 'admin' || loggedUser?.role === 'doctor'
      const target = requestedFrom || (isStaffPortal ? '/admin' : '/book-appointment')
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your details.')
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

      {/* Clinical Teal-to-Navy Translucent Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-br from-[#0A353D]/80 via-[#123A46]/75 to-[#3D0A35]/75 backdrop-blur-[2px]"
      />

      {/* Standalone Login Card Container */}
      <div className="relative z-10 w-full max-w-md lg:max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white/95 backdrop-blur-xl rounded-2xl sm:rounded-[28px] shadow-2xl overflow-hidden border border-white/40 my-auto">
        {/* Left Clinical Brand Panel (Compact on Mobile, Full on Desktop) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#007C88] via-[#065E68] to-[#173C4B] text-white p-5 sm:p-7 lg:p-9 flex flex-col justify-between">
          <div className="flex flex-col items-start">
            <div className="w-full flex items-center justify-between lg:flex-col lg:items-start gap-3 mb-3 lg:mb-6">
              <div className="bg-white rounded-xl sm:rounded-2xl px-3 py-1.5 sm:px-4 sm:py-2.5 shadow-sm">
                <MalikLogo size="small" />
              </div>

              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-100 hover:text-white transition-colors lg:order-first lg:mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
                <span className="hidden lg:inline">to Hospital</span>
              </Link>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-tight">
              Patient Care &amp; Slot Portal
            </h1>
            <p className="hidden lg:block mt-3 text-sm text-teal-100/90 leading-relaxed">
              Sign in to book online video consultations or offline in-person hospital visits at Malik Life Care Hospital, Krishnagiri.
            </p>
          </div>

          <div className="hidden lg:block mt-8 pt-6 border-t border-white/15 space-y-3 text-xs text-teal-50">
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Real-time Online &amp; Offline slot availability</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0" />
              <span>Instant booking reference &amp; easy rescheduling</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 bg-white">
          <div className="mb-4 sm:mb-6">
            <h2 className="text-lg sm:text-2xl font-extrabold text-[#173C4B]">
              {mode === 'login' ? 'Welcome Back' : 'Create Patient Account'}
            </h2>
            <p className="text-xs sm:text-sm text-[#6B8A8D] mt-0.5 sm:mt-1">
              {mode === 'login'
                ? 'Enter your registered phone number or email to continue.'
                : 'Register once for faster online and offline slot bookings.'}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F2F6F7] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#007C88] shadow-xs'
                  : 'text-[#4A6568] hover:text-[#173C4B]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#680858] shadow-xs'
                  : 'text-[#4A6568] hover:text-[#173C4B]'
              }`}
            >
              New Patient
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'login' ? (
              <div>
                <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                  Phone Number or Email *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    placeholder="e.g. 9876543210 or email@gmail.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] focus:ring-2 focus:ring-[#007C88]/15"
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Your full name"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] focus:ring-2 focus:ring-[#007C88]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                      Phone Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        placeholder="10-digit number"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] focus:ring-2 focus:ring-[#007C88]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[0.7rem] font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                      Email (Optional)
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] focus:ring-2 focus:ring-[#007C88]/15"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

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
                  minLength={6}
                  placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] focus:ring-2 focus:ring-[#007C88]/15"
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
              className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 ${
                mode === 'login' ? 'btn-teal' : 'btn-purple'
              }`}
            >
              {mode === 'login' ? (
                <LogIn className="w-4 h-4 text-white" />
              ) : (
                <UserPlus className="w-4 h-4 text-white" />
              )}
              <span className="text-white">
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to Portal'
                  : 'Create Patient Account'}
              </span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <Link
              to="/"
              className="inline-flex items-center gap-1 font-bold text-[#007C88] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Home</span>
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 font-bold text-[#680858] hover:underline"
            >
              <span>Doctor / Admin Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
