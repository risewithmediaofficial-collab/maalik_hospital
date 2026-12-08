import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  Clock,
  Video,
  Building2,
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  XCircle,
  User,
  Phone,
  LogIn,
  Stethoscope,
  ArrowRight,
  ArrowLeft,
  Check,
  LogOut,
  FileText,
} from 'lucide-react'
import { Container, Badge, Card } from '../components/ui/index'
import { MalikLogo } from '../components/common/BrandLogo'
import PrescriptionModal from '../components/common/PrescriptionModal'
import { DEPARTMENTS, LEADERSHIP, HOSPITAL } from '../data/constants'
import { useAuth } from '../context/AuthContext'
import {
  fetchSlotAvailability,
  createBooking,
  fetchBookings,
  updateBookingStatus,
} from '../services/bookingApi'

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const DEPARTMENT_OPTIONS = [
  ...DEPARTMENTS.map((d) => d.name),
  'VAARIS Fertility & IVF',
]

const DOCTOR_OPTIONS = [
  'Any Available Specialist',
  ...LEADERSHIP.map((d) => d.name),
]

const BOOKING_STEPS = [
  { num: 1, label: 'Mode & Department' },
  { num: 2, label: 'Date & Time Slot' },
  { num: 3, label: 'Patient Details' },
]

export default function BookAppointmentPage() {
  const { user, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('book') // 'book' | 'manage'
  const [step, setStep] = useState(1) // 1 | 2 | 3

  // Booking form state
  const [bookingMode, setBookingMode] = useState('offline') // 'online' | 'offline'
  const [department, setDepartment] = useState(DEPARTMENT_OPTIONS[0])
  const [doctorName, setDoctorName] = useState(DOCTOR_OPTIONS[0])
  const [selectedDate, setSelectedDate] = useState(getTodayDate)
  const [selectedSlot, setSelectedSlot] = useState('')
  const [slots, setSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [slotsError, setSlotsError] = useState('')

  const [patientName, setPatientName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (user) {
      setPatientName((prev) => prev || user.name || '')
      setPhone((prev) => prev || user.phone || '')
      setEmail((prev) => prev || user.email || '')
    }
  }, [user])

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [confirmedBooking, setConfirmedBooking] = useState(null)

  // Manage / Lookup bookings state
  const [lookupQuery, setLookupQuery] = useState('')
  const [filterMode, setFilterMode] = useState('')
  const [bookingsList, setBookingsList] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(false)
  const [bookingsError, setBookingsError] = useState('')
  const [selectedRxBooking, setSelectedRxBooking] = useState(null)

  const loadSlots = useCallback(async () => {
    if (!selectedDate) return
    setSlotsLoading(true)
    setSlotsError('')
    try {
      const data = await fetchSlotAvailability({
        date: selectedDate,
        mode: bookingMode,
        type: 'consultation',
        department,
      })
      setSlots(data.slots || [])
      if (selectedSlot) {
        const match = (data.slots || []).find((s) => s.time === selectedSlot)
        if (match && !match.available) {
          setSelectedSlot('')
        }
      }
    } catch (err) {
      setSlotsError(err.message || 'Could not load slot availability.')
      setSlots([])
    } finally {
      setSlotsLoading(false)
    }
  }, [selectedDate, bookingMode, department, selectedSlot])

  useEffect(() => {
    if (activeTab === 'book' && !confirmedBooking) {
      loadSlots()
    }
  }, [activeTab, confirmedBooking, selectedDate, bookingMode, department, loadSlots])

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true)
    setBookingsError('')
    try {
      const q = lookupQuery.trim()
      const isRef = q.toUpperCase().startsWith('MLC-')
      const data = await fetchBookings({
        ref: isRef ? q : '',
        phone: !isRef && q ? q : '',
        mode: filterMode,
        mine: Boolean(user && !q),
      })
      setBookingsList(data.bookings || [])
    } catch (err) {
      setBookingsError(err.message || 'Unable to load bookings.')
    } finally {
      setBookingsLoading(false)
    }
  }, [lookupQuery, filterMode, user])

  useEffect(() => {
    if (activeTab === 'manage') {
      loadBookings()
    }
  }, [activeTab, filterMode, loadBookings])

  const handleBookSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')

    if (!selectedSlot) {
      setSubmitError('Please select an available time slot.')
      setStep(2)
      return
    }

    setSubmitting(true)
    try {
      const res = await createBooking({
        bookingType: 'consultation',
        bookingMode,
        department,
        doctorName,
        date: selectedDate,
        slot: selectedSlot,
        patientName,
        phone,
        email,
        notes,
      })
      setConfirmedBooking(res.booking)
    } catch (err) {
      setSubmitError(err.message || 'Failed to book slot. Please try again.')
      loadSlots()
    } finally {
      setSubmitting(false)
    }
  }

  const handleCancelBooking = async (booking) => {
    try {
      await updateBookingStatus(booking.id, 'cancelled')
      loadBookings()
      loadSlots()
    } catch (err) {
      setBookingsError(err.message || 'Could not cancel booking.')
    }
  }

  const resetForm = () => {
    setConfirmedBooking(null)
    setSelectedSlot('')
    setNotes('')
    setSubmitError('')
    setStep(1)
    loadSlots()
  }

  return (
    <div className="min-h-screen bg-[#F9FBFC] flex flex-col overflow-x-hidden">
      {/* Standalone Portal Top Bar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <Container>
          <div className="py-3 flex items-center justify-between gap-3">
            <Link to="/" className="shrink-0">
              <MalikLogo />
            </Link>
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A6568] hover:text-[#007C88] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Hospital Website</span>
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border border-gray-200 bg-white text-[#173C4B] hover:border-red-300 hover:text-red-600 transition-colors"
                >
                  <span className="max-w-[110px] truncate">{user.name}</span>
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                </button>
              )}
            </div>
          </div>
        </Container>
      </header>

      <section className="py-8 sm:py-12 flex-1 print:hidden">
      <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* LEFT COLUMN: Title, Mode Switcher, Step Tracker & Live Summary (Span 5) */}
            <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto lg:pr-2 space-y-5">
            <div>
              <Badge variant="primary" className="mb-3">
                <Calendar className="w-3.5 h-3.5 text-[#007C88]" />
                <span>Online &amp; Offline Slot Booking</span>
              </Badge>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#173C4B] leading-tight">
                Book Your <span className="text-[#007C88]">Consultation Slot</span>
              </h1>

              {/* Tab Switcher */}
              <div className="mt-5 flex w-full sm:inline-flex sm:w-auto p-1 rounded-full bg-white border border-gray-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('book')}
                  className={`flex-1 sm:flex-initial text-center px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                    activeTab === 'book'
                      ? 'bg-[#007C88] text-white shadow-xs'
                      : 'text-[#4A6568] hover:text-[#173C4B]'
                  }`}
                >
                  Book New Slot
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('manage')}
                  className={`flex-1 sm:flex-initial text-center px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                    activeTab === 'manage'
                      ? 'bg-[#680858] text-white shadow-xs'
                      : 'text-[#4A6568] hover:text-[#173C4B]'
                  }`}
                >
                  Check / Manage
                </button>
              </div>
            </div>

            {activeTab === 'book' && !confirmedBooking && (
              <Card className="space-y-5">
                {/* Step Progress List */}
                <div className="space-y-2.5">
                  <span className="block text-[0.7rem] font-bold uppercase tracking-wider text-[#6B8A8D]">
                    Booking Progress
                  </span>
                  {BOOKING_STEPS.map((item) => {
                    const isActive = step === item.num
                    const isDone =
                      (item.num === 1 && step > 1) ||
                      (item.num === 2 && step > 2 && Boolean(selectedSlot))
                    const canClick =
                      item.num === 1 ||
                      (item.num === 2 && Boolean(department)) ||
                      (item.num === 3 && Boolean(selectedSlot))

                    return (
                      <button
                        key={item.num}
                        type="button"
                        disabled={!canClick}
                        onClick={() => canClick && setStep(item.num)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                          isActive
                            ? 'border-[#007C88] bg-[#E6F5F6]/60'
                            : isDone
                            ? 'border-emerald-200 bg-[#EDF8F2]/60'
                            : 'border-gray-100 bg-[#F9FBFC] opacity-75'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            isActive
                              ? 'bg-[#007C88] text-white'
                              : isDone
                              ? 'bg-[#4B9B75] text-white'
                              : 'bg-gray-200 text-[#4A6568]'
                          }`}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5" /> : item.num}
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-[#173C4B]">
                          {item.label}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Live Selection Summary */}
                <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-[#4A6568]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-[0.65rem] text-[#6B8A8D]">
                      Current Selection
                    </span>
                    <span
                      className={`text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                        bookingMode === 'online'
                          ? 'bg-[#F5EEF4] text-[#680858]'
                          : 'bg-[#E6F5F6] text-[#007C88]'
                      }`}
                    >
                      {bookingMode === 'online' ? 'Online Consult' : 'Offline Visit'}
                    </span>
                  </div>
                  <p className="flex items-center gap-2 font-bold text-[#173C4B]">
                    <Stethoscope className="w-3.5 h-3.5 text-[#007C88] shrink-0" />
                    <span>{department}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-[#007C88] shrink-0" />
                    <span>{doctorName}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#007C88] shrink-0" />
                    <span>
                      {selectedDate}
                      {selectedSlot ? (
                        <strong className="text-[#007C88]"> · {selectedSlot}</strong>
                      ) : (
                        ' · No slot picked yet'
                      )}
                    </span>
                  </p>
                </div>
              </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B8A8D] px-1">
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1 font-bold text-[#007C88] hover:underline"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in to auto-fill details</span>
                </Link>
              )}
              <span>
                Helpline:{' '}
                <a href={`tel:${HOSPITAL.phone}`} className="font-bold text-[#173C4B]">
                  {HOSPITAL.phone}
                </a>
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: Step-by-Step Form Wizard or Manage Bookings (Span 7) */}
          <div className="lg:col-span-7 min-w-0">
            {activeTab === 'book' ? (
              confirmedBooking ? (
                <Card className="text-center py-10 sm:py-12">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-[#EDF8F2] text-[#4B9B75] flex items-center justify-center mb-4">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <span className="inline-block bg-[#E6F5F6] text-[#007C88] text-xs font-bold px-3.5 py-1 rounded-full mb-3 uppercase tracking-wider">
                    {confirmedBooking.booking_mode === 'online'
                      ? 'Online Video / Tele-Consult'
                      : 'Offline Hospital Visit'}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#173C4B] mb-2">
                    Slot Confirmed!
                  </h2>
                  <p className="text-sm text-[#4A6568] mb-5">
                    Reference ID:{' '}
                    <strong className="text-[#007C88] text-base">
                      {confirmedBooking.reference}
                    </strong>
                  </p>

                  <div className="max-w-md mx-auto text-left bg-[#F9FBFC] border border-gray-100 rounded-2xl p-5 space-y-2 text-xs sm:text-sm text-[#173C4B] mb-6">
                    <p>
                      <strong>Patient:</strong> {confirmedBooking.patient_name}
                    </p>
                    <p>
                      <strong>Phone:</strong> {confirmedBooking.phone}
                    </p>
                    <p>
                      <strong>Department:</strong> {confirmedBooking.department}
                    </p>
                    {confirmedBooking.doctor_name && (
                      <p>
                        <strong>Specialist:</strong> {confirmedBooking.doctor_name}
                      </p>
                    )}
                    <p>
                      <strong>Date &amp; Time:</strong> {confirmedBooking.booking_date} at{' '}
                      {confirmedBooking.time_slot}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="btn-teal px-7 py-3 rounded-full text-sm font-bold"
                    >
                      Book Another Slot
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('manage')}
                      className="px-6 py-3 rounded-full border border-gray-200 bg-white text-sm font-bold text-[#173C4B] hover:border-[#680858]"
                    >
                      View My Bookings
                    </button>
                  </div>
                </Card>
              ) : (
                <Card>
                  <form onSubmit={handleBookSubmit} className="space-y-6">
                    {/* STEP 1: Mode, Department & Doctor */}
                    {step === 1 && (
                      <div className="space-y-5">
                        <div>
                          <span className="text-xs font-bold text-[#007C88] uppercase tracking-wider">
                            Step 1 of 3
                          </span>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-[#173C4B] mt-0.5">
                            Choose Consultation Mode &amp; Department
                          </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setBookingMode('offline')
                              setSelectedSlot('')
                            }}
                            className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${
                              bookingMode === 'offline'
                                ? 'border-[#007C88] bg-[#E6F5F6]/50'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                bookingMode === 'offline'
                                  ? 'bg-[#007C88] text-white'
                                  : 'bg-gray-100 text-[#4A6568]'
                              }`}
                            >
                              <Building2 className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-sm font-extrabold text-[#173C4B]">
                                Offline Hospital Visit
                              </h3>
                              <p className="text-xs text-[#6B8A8D] mt-0.5">
                                Visit Malik Life Care Hospital in person.
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setBookingMode('online')
                              setSelectedSlot('')
                            }}
                            className={`p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3 ${
                              bookingMode === 'online'
                                ? 'border-[#680858] bg-[#F5EEF4]/70'
                                : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                          >
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                bookingMode === 'online'
                                  ? 'bg-[#680858] text-white'
                                  : 'bg-gray-100 text-[#4A6568]'
                              }`}
                            >
                              <Video className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="text-sm font-extrabold text-[#173C4B]">
                                Online Video / Tele-Consult
                              </h3>
                              <p className="text-xs text-[#6B8A8D] mt-0.5">
                                Consult our specialist remotely by video/call.
                              </p>
                            </div>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="min-w-0">
                            <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                              Department *
                            </label>
                            <select
                              value={department}
                              onChange={(e) => {
                                setDepartment(e.target.value)
                                setSelectedSlot('')
                              }}
                              className="w-full max-w-full min-w-0 truncate px-3.5 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                            >
                              {DEPARTMENT_OPTIONS.map((dept) => (
                                <option key={dept} value={dept}>
                                  {dept}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="min-w-0">
                            <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                              Preferred Doctor
                            </label>
                            <select
                              value={doctorName}
                              onChange={(e) => setDoctorName(e.target.value)}
                              className="w-full max-w-full min-w-0 truncate px-3.5 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                            >
                              {DOCTOR_OPTIONS.map((doc) => (
                                <option key={doc} value={doc}>
                                  {doc}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="btn-teal w-full py-3.5 rounded-full font-bold text-sm flex items-center justify-center gap-2 shadow-sm"
                        >
                          <span className="text-white">Next: Select Date &amp; Time Slot</span>
                          <ArrowRight className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    )}

                    {/* STEP 2: Date & Time Slot */}
                    {step === 2 && (
                      <div className="space-y-5">
                        <div>
                          <span className="text-xs font-bold text-[#007C88] uppercase tracking-wider">
                            Step 2 of 3
                          </span>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-[#173C4B] mt-0.5">
                            Pick Date &amp; Available Time Slot
                          </h2>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1.5">
                            Consultation Date *
                          </label>
                          <input
                            type="date"
                            min={getTodayDate()}
                            value={selectedDate}
                            onChange={(e) => {
                              setSelectedDate(e.target.value)
                              setSelectedSlot('')
                            }}
                            required
                            className="w-full sm:max-w-xs px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2.5">
                            <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider">
                              {bookingMode === 'online' ? 'Online' : 'Offline'} Time Slots *
                            </label>
                            <span className="text-[0.7rem] text-[#007C88] font-bold">
                              {slotsLoading
                                ? 'Checking live slots...'
                                : `${slots.filter((s) => s.available).length} slots open`}
                            </span>
                          </div>

                          {slotsError && (
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 mb-3 flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>{slotsError}</span>
                            </div>
                          )}

                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-64 overflow-y-auto pr-1">
                            {slots.map((slotObj) => {
                              const isSelected = selectedSlot === slotObj.time
                              const isBooked = !slotObj.available
                              return (
                                <button
                                  key={slotObj.time}
                                  type="button"
                                  disabled={isBooked}
                                  onClick={() => {
                                    setSelectedSlot(slotObj.time)
                                    setStep(3)
                                  }}
                                  className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                                    isBooked
                                      ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through'
                                      : isSelected
                                      ? bookingMode === 'online'
                                        ? 'bg-[#680858] text-white border-[#680858] shadow-sm'
                                        : 'bg-[#007C88] text-white border-[#007C88] shadow-sm'
                                      : 'bg-white text-[#173C4B] border-gray-200 hover:border-[#007C88]'
                                  }`}
                                >
                                  {slotObj.time}
                                </button>
                              )
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="px-5 py-3 rounded-full border border-gray-200 text-sm font-bold text-[#4A6568] hover:bg-gray-100 inline-flex items-center gap-1.5"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Back</span>
                          </button>
                          <button
                            type="button"
                            disabled={!selectedSlot}
                            onClick={() => setStep(3)}
                            className="btn-teal flex-1 py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-40"
                          >
                            <span className="text-white">Next: Enter Patient Details</span>
                            <ArrowRight className="w-4 h-4 text-white" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* STEP 3: Patient Details & Confirm */}
                    {step === 3 && (
                      <div className="space-y-4">
                        <div>
                          <span className="text-xs font-bold text-[#007C88] uppercase tracking-wider">
                            Step 3 of 3
                          </span>
                          <h2 className="text-xl sm:text-2xl font-extrabold text-[#173C4B] mt-0.5">
                            Enter Patient Details &amp; Confirm
                          </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1">
                              Patient Full Name *
                            </label>
                            <input
                              type="text"
                              value={patientName}
                              onChange={(e) => setPatientName(e.target.value)}
                              required
                              placeholder="Full name"
                              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1">
                              Phone Number *
                            </label>
                            <input
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              required
                              placeholder="10-digit mobile number"
                              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1">
                            Email (Optional)
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="For booking updates"
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#173C4B] uppercase tracking-wider mb-1">
                            Symptoms / Notes (Optional)
                          </label>
                          <textarea
                            rows="2"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Briefly describe your reason for visit..."
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88] resize-none"
                          />
                        </div>

                        {submitError && (
                          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{submitError}</span>
                          </div>
                        )}

                        <div className="flex items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStep(2)}
                            className="px-5 py-3.5 rounded-full border border-gray-200 text-sm font-bold text-[#4A6568] hover:bg-gray-100 inline-flex items-center gap-1.5"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Back</span>
                          </button>
                          <button
                            type="submit"
                            disabled={submitting}
                            className={`flex-1 py-3.5 rounded-full font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 ${
                              bookingMode === 'online' ? 'btn-purple' : 'btn-teal'
                            }`}
                          >
                            <Clock className="w-4 h-4 text-white" />
                            <span className="text-white">
                              {submitting
                                ? 'Booking Slot...'
                                : `Confirm ${bookingMode === 'online' ? 'Online' : 'Offline'} Slot`}
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </form>
                </Card>
              )
            ) : (
              /* Manage / Lookup Bookings */
              <div className="space-y-4">
                <Card>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={lookupQuery}
                        onChange={(e) => setLookupQuery(e.target.value)}
                        placeholder="Search by Reference (MLC-...) or Phone..."
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
                      />
                    </div>
                    <select
                      value={filterMode}
                      onChange={(e) => setFilterMode(e.target.value)}
                      className="w-full sm:w-auto min-w-0 px-4 py-3 rounded-xl border border-gray-200 text-sm font-medium text-[#173C4B] bg-white"
                    >
                      <option value="">All Modes</option>
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                    </select>
                    <button
                      type="button"
                      onClick={loadBookings}
                      className="btn-teal px-6 py-3 rounded-xl text-sm font-bold shrink-0"
                    >
                      Search
                    </button>
                  </div>
                </Card>

                {bookingsError && (
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
                    {bookingsError}
                  </div>
                )}

                {bookingsLoading ? (
                  <Card className="text-center py-10 text-sm text-[#4A6568]">
                    Loading bookings...
                  </Card>
                ) : bookingsList.length === 0 ? (
                  <Card className="text-center py-10 text-sm text-[#6B8A8D]">
                    No bookings found matching your search.
                  </Card>
                ) : (
                  <div className="space-y-3.5 lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto pr-1">
                    {bookingsList.map((b) => (
                      <Card
                        key={b.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black text-[#007C88]">
                              {b.reference}
                            </span>
                            <span
                              className={`text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                b.booking_mode === 'online'
                                  ? 'bg-[#F5EEF4] text-[#680858]'
                                  : 'bg-[#E6F5F6] text-[#007C88]'
                              }`}
                            >
                              {b.booking_mode}
                            </span>
                            <span className="text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full bg-gray-100 text-[#173C4B] uppercase">
                              {b.booking_type}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                                b.status === 'cancelled'
                                  ? 'bg-red-50 text-red-600'
                                  : 'bg-[#EDF8F2] text-[#4B9B75]'
                              }`}
                            >
                              {b.status === 'cancelled' ? (
                                <XCircle className="w-3 h-3" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              {b.status}
                            </span>
                          </div>

                          <h3 className="text-sm sm:text-base font-extrabold text-[#173C4B]">
                            {b.booking_type === 'lab' ? b.test_name : b.department}
                            {b.doctor_name ? ` — ${b.doctor_name}` : ''}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A6568]">
                            <span className="inline-flex items-center gap-1">
                              <User className="w-3.5 h-3.5" />
                              {b.patient_name}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5" />
                              {b.phone}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#173C4B]">
                              <Calendar className="w-3.5 h-3.5 text-[#007C88]" />
                              {b.booking_date} · {b.time_slot}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                          {b.booking_mode === 'online' && b.video_link && b.status !== 'cancelled' && (
                            <a
                              href={b.video_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#680858] text-white text-xs font-bold hover:bg-[#800060]"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Video</span>
                            </a>
                          )}

                          {(b.consultation?.diagnosis ||
                            b.consultation?.medications?.length > 0 ||
                            b.consultation?.handwrittenNote) && (
                            <button
                              type="button"
                              onClick={() => setSelectedRxBooking(b)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E6F5F6] text-[#007C88] text-xs font-bold hover:bg-teal-100"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Rx</span>
                            </button>
                          )}

                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b)}
                              className="px-4 py-2 rounded-full border border-red-200 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                            >
                              Cancel Slot
                            </button>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
      </section>

      {selectedRxBooking && (
        <PrescriptionModal booking={selectedRxBooking} onClose={() => setSelectedRxBooking(null)} />
      )}
    </div>
  )
}
