import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  Phone,
  ShieldCheck,
  KeyRound,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  HeartHandshake,
  RefreshCw,
  Ticket,
  Search,
} from 'lucide-react'
import { Container, Badge, Card } from '../components/ui/index'
import FunnelHeader from '../components/layout/FunnelHeader'
import { useAuth } from '../context/AuthContext'
import {
  sendLifeCareOtp,
  verifyLifeCareOtp,
  trackLifeCareTicket,
} from '../services/bookingApi'

export const LIFE_CARE_SESSION_KEY = 'maalik_life_care_session_token'
export const LIFE_CARE_USER_KEY = 'maalik_life_care_user'

export default function LifeCareHelpPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || '')
      setPhone((prev) => prev || user.phone || '')
    }
  }, [user])
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [devOtpHint, setDevOtpHint] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [resendsRemaining, setResendsRemaining] = useState(3)

  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [error, setError] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  // Live Ticket Tracker state
  const [showTracker, setShowTracker] = useState(false)
  const [trackTicketId, setTrackTicketId] = useState('')
  const [trackPhone, setTrackPhone] = useState('')
  const [tracking, setTracking] = useState(false)
  const [trackError, setTrackError] = useState('')
  const [trackedTicket, setTrackedTicket] = useState(null)

  const handleTrackTicket = async (e) => {
    e.preventDefault()
    setTrackError('')
    setTrackedTicket(null)
    setTracking(true)
    try {
      const res = await trackLifeCareTicket({
        ticketId: trackTicketId.trim(),
        phone: trackPhone.replace(/\D/g, ''),
      })
      setTrackedTicket(res.ticket)
    } catch (err) {
      setTrackError(err.message || 'Could not find matching ticket.')
    } finally {
      setTracking(false)
    }
  }

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const handleSendOtp = async () => {
    setError('')
    setStatusMsg('')

    const cleanName = name.trim()
    const cleanPhone = phone.replace(/\D/g, '')

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }

    setSendingOtp(true)
    try {
      const res = await sendLifeCareOtp({ name: cleanName, phone: cleanPhone })
      setOtpSent(true)
      setCooldown(res.cooldownSeconds || 30)
      if (typeof res.resendsRemaining === 'number') {
        setResendsRemaining(res.resendsRemaining)
      }
      setStatusMsg(res.message || 'OTP sent successfully.')
      setDevOtpHint(res.devOtp || '')
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Please try again.')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerifyAndContinue = async (e) => {
    e.preventDefault()
    setError('')

    const cleanPhone = phone.replace(/\D/g, '')
    const cleanOtp = otp.trim()

    if (!otpSent) {
      setError('Please request an OTP first.')
      return
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit OTP sent to your mobile.')
      return
    }

    setVerifyingOtp(true)
    try {
      const res = await verifyLifeCareOtp({ phone: cleanPhone, otp: cleanOtp })
      sessionStorage.setItem(LIFE_CARE_SESSION_KEY, res.helpSessionToken)
      sessionStorage.setItem(LIFE_CARE_USER_KEY, JSON.stringify(res.user))
      navigate('/life-care-help/questionnaire')
    } catch (err) {
      setError(err.message || 'OTP verification failed. Please check the code and retry.')
    } finally {
      setVerifyingOtp(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F9FBFC] flex flex-col overflow-x-hidden">
      <FunnelHeader currentStep={1} />
      <section className="py-6 sm:py-10 flex-1">
      <Container>
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Header */}
          <div className="text-center space-y-2.5">
            <Badge variant="primary" className="mx-auto">
              <HeartHandshake className="w-3.5 h-3.5 text-[#007C88]" />
              <span>2-Step Guided Patient Support</span>
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#173C4B]">
              Life Care Help
            </h1>
            <p className="text-sm sm:text-base text-[#4A6568] max-w-2xl mx-auto">
              Verify your mobile number with OTP and share your medical enquiry so our care desk can assist you promptly.
            </p>
          </div>

          {/* Welcome & OTP Verification Form / Ticket Tracker */}
          <Card className="p-5 sm:p-8">
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#173C4B]">
                  {showTracker ? 'Track Ticket Status' : 'Verify Your Mobile Number'}
                </h2>
                <p className="text-xs sm:text-sm text-[#6B8A8D] mt-1">
                  {showTracker
                    ? 'Enter your Ticket Number and registered Mobile Number to check your status.'
                    : 'Enter your name and mobile number to receive a 6-digit verification OTP.'}
                </p>
              </div>

              {!showTracker && (
                <button
                  type="button"
                  onClick={() => {
                    setShowTracker(true)
                    setTrackError('')
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#CBE7EA] bg-[#F4F9F9] hover:bg-[#E6F5F6] text-xs font-bold text-[#007C88] transition-colors self-start sm:self-auto shrink-0"
                >
                  <Ticket className="w-3.5 h-3.5" />
                  <span>Already Submitted? Track Ticket</span>
                </button>
              )}
            </div>

            {showTracker ? (
              <div className="space-y-4">
                <form onSubmit={handleTrackTicket} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                        Ticket Number *
                      </label>
                      <div className="relative">
                        <Ticket className="w-4 h-4 text-[#6B8A8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={trackTicketId}
                          onChange={(e) => setTrackTicketId(e.target.value.toUpperCase())}
                          placeholder="Ticket ID (e.g. LCH-...)"
                          required
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                        Mobile Number *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#6B8A8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={trackPhone}
                          onChange={(e) => setTrackPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                          placeholder="10-digit mobile number"
                          required
                          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={tracking}
                    className="btn-teal w-full py-3.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    <Search className="w-4 h-4 text-white" />
                    <span className="text-white">{tracking ? 'Checking...' : 'Check Status'}</span>
                  </button>
                </form>

                {trackError && (
                  <p className="text-xs sm:text-sm text-red-600 font-semibold">{trackError}</p>
                )}

                {trackedTicket && (
                  <div className="p-4 rounded-2xl bg-[#F4F9F9] border border-[#CBE7EA] text-xs sm:text-sm space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-[#007C88]">{trackedTicket.ticketId}</strong>
                      <span className="px-2.5 py-0.5 rounded-full text-[0.7rem] font-extrabold uppercase bg-white border border-[#CBE7EA] text-[#173C4B]">
                        {trackedTicket.status}
                      </span>
                    </div>
                    <p className="text-[#173C4B]">
                      <strong>Patient:</strong> {trackedTicket.name} ·{' '}
                      <span className="text-[#6B8A8D]">
                        Submitted {new Date(trackedTicket.submittedAt).toLocaleString()}
                      </span>
                    </p>
                    {trackedTicket.assignedTo && (
                      <p className="text-[#173C4B]">
                        <strong>Assigned Care Coordinator / Doctor:</strong> {trackedTicket.assignedTo}
                      </p>
                    )}
                    {trackedTicket.convertedBookingRef && (
                      <p className="text-[#336e52] font-bold">
                        Appointment Scheduled · Ref: {trackedTicket.convertedBookingRef}
                      </p>
                    )}
                    {trackedTicket.remarks && (
                      <p className="text-[#4A6568]">
                        <strong>Care Desk Note:</strong> {trackedTicket.remarks}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTracker(false)
                      setTrackError('')
                    }}
                    className="btn-purple w-full py-3 rounded-full text-sm font-bold text-white flex items-center justify-center gap-2"
                  >
                    <span>New Ticket</span>
                  </button>
                </div>
              </div>
            ) : (
              <>

            {error && (
              <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {statusMsg && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#EDF8F2] border border-emerald-200 text-xs sm:text-sm text-[#173C4B] space-y-1">
                <div className="flex items-center gap-2 font-bold text-[#336e52]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{statusMsg}</span>
                </div>
                {devOtpHint && (
                  <p className="text-xs text-[#4A6568] pl-6">
                    Test / Demo OTP: <strong className="text-[#007C88] tracking-widest">{devOtpHint}</strong>
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleVerifyAndContinue} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                    Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B8A8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      disabled={otpSent}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88] disabled:bg-gray-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6B8A8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      required
                      disabled={otpSent}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88] disabled:bg-gray-50"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp || cooldown > 0}
                  className="btn-purple px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
                >
                  <RefreshCw className={`w-4 h-4 text-white ${sendingOtp ? 'animate-spin' : ''}`} />
                  <span className="text-white">
                    {sendingOtp
                      ? 'Sending OTP...'
                      : cooldown > 0
                      ? `Resend OTP (${cooldown}s)`
                      : otpSent
                      ? 'Resend OTP'
                      : 'Send OTP'}
                  </span>
                </button>

                {otpSent && (
                  <div className="flex items-center gap-3 text-xs text-[#6B8A8D]">
                    <span>Resends left: {resendsRemaining}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false)
                        setOtp('')
                        setStatusMsg('')
                        setDevOtpHint('')
                        setError('')
                      }}
                      className="font-bold text-[#007C88] hover:underline"
                    >
                      Change Number
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 space-y-4">
                {otpSent && devOtpHint && (
                  <div className="p-3.5 sm:p-4 rounded-2xl bg-[#E6F5F6] border border-[#CBE7EA] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="block text-[0.68rem] font-extrabold uppercase tracking-wider text-[#007C88]">
                        Your Verification OTP (On-Screen Demo)
                      </span>
                      <span className="text-xl sm:text-2xl font-black tracking-[0.25em] text-[#173C4B] font-mono">
                        {devOtpHint}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtp(devOtpHint)}
                      className="px-4 py-2 rounded-full bg-white border border-[#007C88] text-xs font-bold text-[#007C88] hover:bg-[#007C88] hover:text-white transition-colors"
                    >
                      Auto-Fill OTP
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                    Enter 6-Digit OTP *
                  </label>
                  <div className="relative sm:max-w-xs">
                    <KeyRound className="w-4 h-4 text-[#6B8A8D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-digit OTP"
                      disabled={!otpSent}
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm font-bold tracking-widest text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88] disabled:bg-gray-50"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!otpSent || verifyingOtp || otp.length !== 6}
                  className="btn-teal w-full py-3.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-55"
                >
                  <ShieldCheck className="w-4 h-4 text-white" />
                  <span className="text-white">
                    {verifyingOtp ? 'Verifying OTP...' : 'Verify & Continue'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>
            </form>
              </>
            )}
          </Card>
        </div>
      </Container>
      </section>
    </div>
  )
}
