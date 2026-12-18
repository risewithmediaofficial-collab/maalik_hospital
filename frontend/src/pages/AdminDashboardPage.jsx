import { useState, useEffect, useCallback } from 'react'
import {
  Shield,
  Users,
  Calendar,
  CheckCircle2,
  XCircle,
  UserPlus,
  Trash2,
  Search,
  Stethoscope,
  AlertCircle,
  LogOut,
  Video,
  FileText,
  Plus,
  X,
  Ban,
  Pill,
  PenTool,
  Printer,
  ClipboardList,
  CalendarOff,
  LifeBuoy,
  Building2,
} from 'lucide-react'
import { Badge, Card } from '../components/ui/index'
import { MalikLogo } from '../components/common/BrandLogo'
import PrescriptionModal from '../components/common/PrescriptionModal'
import TouchRxPad from '../components/common/TouchRxPad'
import LifeCareEnquiriesTab from '../components/admin/LifeCareEnquiriesTab'
import TestimonialsTab from '../components/admin/TestimonialsTab'
import { DEPARTMENTS } from '../data/constants'
import { useAuth } from '../context/AuthContext'
import {
  fetchAdminOverview,
  fetchAdminUsers,
  createAdminUser,
  updateAdminUserAccess,
  deleteAdminUser,
  updateBookingStatus,
  deleteAdminBooking,
  saveConsultation,
  fetchBlockedSlots,
  createBlockedSlot,
  deleteBlockedSlot,
  fetchMedicines,
  createMedicine,
  deleteMedicine,
  fetchAdminLifeCareEnquiries,
  fetchAdminTestimonials,
} from '../services/bookingApi'

const TIME_SLOTS = [
  'ALL',
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM',
]

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function AdminDashboardPage() {
  const { user, logout } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [activeTab, setActiveTab] = useState('bookings') // 'bookings' | 'schedule' | 'access'
  const [stats, setStats] = useState({})
  const [bookings, setBookings] = useState([])
  const [users, setUsers] = useState([])
  const [blockedSlots, setBlockedSlots] = useState([])
  const [lifeCareEnquiries, setLifeCareEnquiries] = useState([])
  const [testimonials, setTestimonials] = useState([])
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Booking filters
  const [search, setSearch] = useState('')
  const [modeFilter, setModeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [onlyToday, setOnlyToday] = useState(false)

  // Consultation / Rx Modal state
  const [consultBooking, setConsultBooking] = useState(null)
  const [rxBookingView, setRxBookingView] = useState(null)
  const [vitals, setVitals] = useState({ bp: '', pulse: '', temp: '', spo2: '', weight: '' })
  const [symptoms, setSymptoms] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [medications, setMedications] = useState([{ name: '', dosage: '', duration: '', instructions: '' }])
  const [labTestsText, setLabTestsText] = useState('')
  const [advice, setAdvice] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [videoLink, setVideoLink] = useState('')
  const [handwrittenNote, setHandwrittenNote] = useState('')
  const [showTouchPad, setShowTouchPad] = useState(false)
  const [savingRx, setSavingRx] = useState(false)

  // Admin Medicine Catalog state
  const [showMedicineForm, setShowMedicineForm] = useState(false)
  const [medName, setMedName] = useState('')
  const [medCategory, setMedCategory] = useState('Tablet')
  const [medDosage, setMedDosage] = useState('1-0-1')
  const [medDuration, setMedDuration] = useState('5 days')
  const [medInstructions, setMedInstructions] = useState('After food')
  const [savingMed, setSavingMed] = useState(false)

  // Slot Blocking / Leave state
  const [blockDate, setBlockDate] = useState(getTodayDate)
  const [blockTimeSlot, setBlockTimeSlot] = useState('ALL')
  const [blockMode, setBlockMode] = useState('all')
  const [blockDept, setBlockDept] = useState(user?.speciality || '')
  const [blockReason, setBlockReason] = useState('Doctor in OT / Unavailable')
  const [blockingSlot, setBlockingSlot] = useState(false)
  const [showBlockForm, setShowBlockForm] = useState(false)

  // New Doctor / Admin form
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRole, setNewRole] = useState('doctor')
  const [newSpeciality, setNewSpeciality] = useState(DEPARTMENTS[0]?.name || 'Orthopaedics')
  const [creating, setCreating] = useState(false)
  const [createMsg, setCreateMsg] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [overview, blockedRes, medRes, enquiryRes] = await Promise.all([
        fetchAdminOverview(),
        fetchBlockedSlots(),
        fetchMedicines(),
        fetchAdminLifeCareEnquiries(),
      ])
      setStats(overview.stats || {})
      setBookings(overview.bookings || [])
      setBlockedSlots(blockedRes.blockedSlots || [])
      setMedicines(medRes.medicines || [])
      setLifeCareEnquiries(enquiryRes.enquiries || [])

      if (isAdmin) {
        const [userRes, testimonialRes] = await Promise.all([
          fetchAdminUsers(),
          fetchAdminTestimonials(),
        ])
        setUsers(userRes.users || [])
        setTestimonials(testimonialRes.testimonials || [])
      }
    } catch (err) {
      setError(err.message || 'Failed to load portal data.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openConsultModal = (b) => {
    const c = b.consultation || {}
    setConsultBooking(b)
    setVitals({
      bp: c.vitals?.bp || '',
      pulse: c.vitals?.pulse || '',
      temp: c.vitals?.temp || '',
      spo2: c.vitals?.spo2 || '',
      weight: c.vitals?.weight || '',
    })
    setSymptoms(c.symptoms || b.notes || '')
    setDiagnosis(c.diagnosis || '')
    setMedications(
      c.medications?.length
        ? c.medications
        : [{ name: '', dosage: '1-0-1', duration: '5 days', instructions: 'After food' }]
    )
    setLabTestsText((c.labTests || []).join(', '))
    setAdvice(c.advice || '')
    setFollowUpDate(c.followUpDate || '')
    setHandwrittenNote(c.handwrittenNote || '')
    setShowTouchPad(Boolean(c.handwrittenNote))
    setVideoLink(
      b.video_link ||
        (b.booking_mode === 'online'
          ? `https://meet.jit.si/MalikLifeCare-${b.reference}`
          : '')
    )
  }

  const handleSaveConsultation = async (nextStatus, openPrintAfter = false) => {
    if (!consultBooking) return
    setSavingRx(true)
    setError('')
    try {
      const labTests = labTestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)

      const res = await saveConsultation(consultBooking.id, {
        vitals,
        symptoms,
        diagnosis,
        medications,
        labTests,
        advice,
        followUpDate,
        handwrittenNote,
        video_link: videoLink,
        status: nextStatus,
      })
      setConsultBooking(null)
      if (openPrintAfter && res?.booking) {
        setRxBookingView(res.booking)
      }
      loadData()
    } catch (err) {
      setError(err.message || 'Could not save consultation.')
    } finally {
      setSavingRx(false)
    }
  }

  const handleQuickPickMedicine = (med) => {
    setMedications((prev) => {
      const emptyIdx = prev.findIndex((m) => !m.name.trim())
      const entry = {
        name: med.name,
        dosage: med.defaultDosage || '1-0-1',
        duration: med.defaultDuration || '5 days',
        instructions: med.defaultInstructions || 'After food',
      }
      if (emptyIdx >= 0) {
        return prev.map((m, i) => (i === emptyIdx ? entry : m))
      }
      return [...prev, entry]
    })
  }

  const handleCreateMedicine = async (e) => {
    e.preventDefault()
    setSavingMed(true)
    setError('')
    try {
      await createMedicine({
        name: medName,
        category: medCategory,
        defaultDosage: medDosage,
        defaultDuration: medDuration,
        defaultInstructions: medInstructions,
      })
      setMedName('')
      setShowMedicineForm(false)
      loadData()
    } catch (err) {
      setError(err.message || 'Could not add medicine.')
    } finally {
      setSavingMed(false)
    }
  }

  const handleDeleteMedicine = async (id) => {
    try {
      await deleteMedicine(id)
      loadData()
    } catch (err) {
      setError(err.message || 'Could not remove medicine.')
    }
  }

  const handleAddMedicineRow = () => {
    setMedications((prev) => [
      ...prev,
      { name: '', dosage: '1-0-1', duration: '5 days', instructions: 'After food' },
    ])
  }

  const handleMedicineChange = (idx, field, val) => {
    setMedications((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: val } : m))
    )
  }

  const handleRemoveMedicineRow = (idx) => {
    setMedications((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleBookingStatus = async (bookingId, status) => {
    try {
      await updateBookingStatus(bookingId, status)
      loadData()
    } catch (err) {
      setError(err.message || 'Could not update booking.')
    }
  }

  const handleDeleteBooking = async (booking) => {
    if (!window.confirm(`Delete booking ${booking.reference} (${booking.patient_name})?`)) return
    try {
      await deleteAdminBooking(booking.id)
      loadData()
    } catch (err) {
      setError(err.message || 'Could not delete booking.')
    }
  }

  const handleBlockSlot = async (e) => {
    e.preventDefault()
    setBlockingSlot(true)
    setError('')
    try {
      await createBlockedSlot({
        date: blockDate,
        time_slot: blockTimeSlot,
        mode: blockMode,
        department: blockDept,
        reason: blockReason,
      })
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to block slot.')
    } finally {
      setBlockingSlot(false)
    }
  }

  const handleUnblockSlot = async (id) => {
    try {
      await deleteBlockedSlot(id)
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to unblock slot.')
    }
  }

  const handleCreateAccount = async (e) => {
    e.preventDefault()
    setCreating(true)
    setCreateMsg('')
    setError('')
    try {
      await createAdminUser({
        name: newName,
        phone: newPhone,
        email: newEmail,
        password: newPassword,
        role: newRole,
        speciality: newSpeciality,
      })
      setCreateMsg(`${newRole === 'doctor' ? 'Doctor' : 'Account'} created successfully.`)
      setNewName('')
      setNewPhone('')
      setNewEmail('')
      setNewPassword('')
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to create account.')
    } finally {
      setCreating(false)
    }
  }

  const handleRoleChange = async (userId, role) => {
    try {
      await updateAdminUserAccess(userId, { role })
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to update role.')
    }
  }

  const handleDeleteUser = async (userId) => {
    try {
      await deleteAdminUser(userId)
      loadData()
    } catch (err) {
      setError(err.message || 'Failed to delete user.')
    }
  }

  const todayStr = getTodayDate()
  const filteredBookings = bookings.filter((b) => {
    if (onlyToday && b.booking_date !== todayStr) return false
    if (modeFilter && b.booking_mode !== modeFilter) return false
    if (statusFilter && b.status !== statusFilter) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const hay = `${b.reference} ${b.patient_name} ${b.phone} ${b.department} ${b.doctor_name}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  return (
    <div className="min-h-screen bg-[#F9FBFC] flex flex-col overflow-x-clip">
      {/* Standalone Admin / Doctor Portal Top Bar (No Website Navbar/Links) */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <MalikLogo />
            <span className="hidden sm:inline-block text-xs font-extrabold px-3 py-1 rounded-full bg-[#F5EEF4] text-[#680858]">
              {isAdmin ? 'Admin Portal' : 'Doctor Portal'}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border border-gray-200 bg-white text-[#173C4B] hover:border-red-300 hover:text-red-600 transition-colors"
            >
              <span className="max-w-[130px] truncate">{user?.name}</span>
              <LogOut className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      <section className="flex-1 flex flex-col lg:flex-row w-full print:hidden">
        {/* LEFT SIDEBAR: Portal Header & Navigation Tabs */}
        <aside className="w-full lg:w-72 xl:w-80 shrink-0 bg-white lg:border-r border-b lg:border-b-0 border-gray-100 lg:sticky lg:top-[61px] lg:h-[calc(100vh-61px)] lg:overflow-y-auto p-4 sm:p-5 space-y-5">
          <div>
            <Badge variant={isAdmin ? 'vaaris' : 'primary'} className="mb-2">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-[#680858]" />
              ) : (
                <Stethoscope className="w-3.5 h-3.5 text-[#007C88]" />
              )}
              <span>{isAdmin ? 'Admin Access Control Portal' : 'Doctor Clinical Portal'}</span>
            </Badge>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#173C4B]">
              Welcome, <span className="text-[#007C88]">{user?.name}</span>
            </h1>
            {user?.speciality && (
              <p className="text-xs sm:text-sm text-[#6B8A8D] mt-0.5">
                Department: {user.speciality}
              </p>
            )}
          </div>

          {/* Navigation Tabs */}
          <nav className="flex flex-col gap-1.5" aria-label="Dashboard Navigation">
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                activeTab === 'bookings'
                  ? 'bg-[#007C88] text-white shadow-xs'
                  : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span className="truncate">Consultation Queue</span>
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'bookings' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                {bookings.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                activeTab === 'schedule'
                  ? 'bg-[#173C4B] text-white shadow-xs'
                  : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <CalendarOff className="w-4 h-4 shrink-0" />
                <span className="truncate">Schedule &amp; Leave</span>
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'schedule' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                {blockedSlots.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('life_care_enquiries')}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                activeTab === 'life_care_enquiries'
                  ? 'bg-[#007C88] text-white shadow-xs'
                  : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <LifeBuoy className="w-4 h-4 shrink-0" />
                <span className="truncate">{isAdmin ? 'Life Care Help – Enquiries' : 'My Care Tickets'}</span>
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'life_care_enquiries' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                {lifeCareEnquiries.length}
              </span>
            </button>
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab('medicines')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                    activeTab === 'medicines'
                      ? 'bg-[#007C88] text-white shadow-xs'
                      : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Pill className="w-4 h-4 shrink-0" />
                    <span className="truncate">Medicine Catalog</span>
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'medicines' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                    {medicines.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('access')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                    activeTab === 'access'
                      ? 'bg-[#680858] text-white shadow-xs'
                      : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Users className="w-4 h-4 shrink-0" />
                    <span className="truncate">Doctors &amp; Access</span>
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'access' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                    {users.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('testimonials')}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-left transition-all flex items-center justify-between gap-2 ${
                    activeTab === 'testimonials'
                      ? 'bg-[#680858] text-white shadow-xs'
                      : 'text-[#4A6568] hover:bg-gray-50 hover:text-[#173C4B]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Video className="w-4 h-4 shrink-0" />
                    <span className="truncate">Video Testimonials</span>
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${activeTab === 'testimonials' ? 'bg-white/20 text-white' : 'bg-gray-100 text-[#173C4B]'}`}>
                    {testimonials.length}
                  </span>
                </button>
              </>
            )}
          </nav>
        </aside>

        {/* RIGHT MAIN CONTENT: Top Overview + Full-View Active Section */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Top Dashboard Overview Stats */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
            <Card className="p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[0.7rem] font-bold uppercase text-[#6B8A8D]">Total Queue</span>
                <p className="text-2xl font-black text-[#173C4B] mt-1">{stats.totalBookings || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EEF5F6] text-[#173C4B] flex items-center justify-center shrink-0">
                <ClipboardList className="w-5 h-5" />
              </div>
            </Card>
            <Card className="p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[0.7rem] font-bold uppercase text-[#680858]">Online Video</span>
                <p className="text-2xl font-black text-[#680858] mt-1">{stats.onlineBookings || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#F5EEF4] text-[#680858] flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" />
              </div>
            </Card>
            <Card className="p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[0.7rem] font-bold uppercase text-[#007C88]">Offline OPD</span>
                <p className="text-2xl font-black text-[#007C88] mt-1">{stats.offlineBookings || 0}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#E8F6F8] text-[#007C88] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
            </Card>
            <Card className="p-4 flex items-center justify-between gap-3">
              <div>
                <span className="text-[0.7rem] font-bold uppercase text-[#4B9B75]">
                  {isAdmin ? 'Doctor Accounts' : 'Completed'}
                </span>
                <p className="text-2xl font-black text-[#4B9B75] mt-1">
                  {isAdmin ? stats.doctorCount || 0 : stats.completedCount || 0}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EDF7F2] text-[#4B9B75] flex items-center justify-center shrink-0">
                {isAdmin ? <Stethoscope className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
              </div>
            </Card>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'bookings' ? (
            <div className="space-y-5">
              {/* Quick Filters */}
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOnlyToday((prev) => !prev)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      onlyToday
                        ? 'bg-[#007C88] text-white border-[#007C88]'
                        : 'bg-white text-[#4A6568] border-gray-200'
                    }`}
                  >
                    Today Only ({todayStr})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModeFilter(modeFilter === 'online' ? '' : 'online')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      modeFilter === 'online'
                        ? 'bg-[#680858] text-white border-[#680858]'
                        : 'bg-white text-[#4A6568] border-gray-200'
                    }`}
                  >
                    Online Video Consults
                  </button>
                  <button
                    type="button"
                    onClick={() => setModeFilter(modeFilter === 'offline' ? '' : 'offline')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      modeFilter === 'offline'
                        ? 'bg-[#007C88] text-white border-[#007C88]'
                        : 'bg-white text-[#4A6568] border-gray-200'
                    }`}
                  >
                    Offline OPD Visits
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="relative sm:col-span-2">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search patient, reference, department..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
                    />
                  </div>
                  <select
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                  >
                    <option value="">All Modes</option>
                    <option value="online">Online Only</option>
                    <option value="offline">Offline Only</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="confirmed">Confirmed (Waiting)</option>
                    <option value="in_consultation">In Consultation</option>
                    <option value="completed">Completed</option>
                    <option value="no_show">No Show</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </Card>

              {/* Bookings Queue List */}
              {loading ? (
                <Card className="text-center py-10 text-sm text-[#4A6568]">Loading appointments...</Card>
              ) : filteredBookings.length === 0 ? (
                <Card className="text-center py-10 text-sm text-[#6B8A8D]">No matching appointments found.</Card>
              ) : (
                <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                  {filteredBookings.map((b) => {
                    const hasRx = Boolean(
                      b.consultation?.diagnosis ||
                        b.consultation?.medications?.length ||
                        b.consultation?.handwrittenNote
                    )
                    return (
                      <Card
                        key={b.id}
                        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-black text-[#007C88]">{b.reference}</span>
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
                              {b.status.replace('_', ' ')}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-extrabold text-[#173C4B]">
                            {b.patient_name} · <span className="font-semibold text-[#4A6568]">{b.phone}</span>
                          </h3>
                          <p className="text-xs text-[#6B8A8D]">
                            {b.booking_type === 'lab' ? b.test_name : b.department}
                            {b.doctor_name ? ` (${b.doctor_name})` : ''} ·{' '}
                            <strong className="text-[#173C4B]">
                              {b.booking_date} at {b.time_slot}
                            </strong>
                          </p>
                          {b.notes && (
                            <p className="text-xs text-[#4A6568] italic">
                              Patient Note: &ldquo;{b.notes}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {b.booking_mode === 'online' && b.video_link && b.status !== 'cancelled' && (
                            <a
                              href={b.video_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#680858] text-white text-xs font-bold hover:bg-[#800060]"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Video</span>
                            </a>
                          )}

                          {b.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => openConsultModal(b)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#007C88] text-white text-xs font-bold hover:bg-[#07545B]"
                            >
                              <Stethoscope className="w-3.5 h-3.5" />
                              <span>{hasRx ? 'Edit Rx / Notes' : 'Consult & Write Rx'}</span>
                            </button>
                          )}

                          {hasRx && (
                            <button
                              type="button"
                              onClick={() => setRxBookingView(b)}
                              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#E6F5F6] text-[#007C88] text-xs font-bold hover:bg-teal-100"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Rx</span>
                            </button>
                          )}

                          {b.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b.id, 'no_show')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-xs font-bold hover:bg-amber-100"
                            >
                              <span>No Show</span>
                            </button>
                          )}

                          {b.status !== 'cancelled' && b.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b.id, 'cancelled')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(b)}
                              className="p-2 rounded-full text-red-500 hover:bg-red-50 border border-red-100"
                              title="Delete booking"
                              aria-label={`Delete booking ${b.reference}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </Card>
                    )
                  })}
                </div>
              )}
            </div>
          ) : activeTab === 'schedule' ? (
            /* Schedule & Leave (Slot Blocking) */
            <div className="space-y-4">
              <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#173C4B]">
                    Schedule &amp; Leave Management
                  </h2>
                  <p className="text-xs text-[#6B8A8D]">
                    Block specific time slots or mark full-day doctor leave.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBlockForm((prev) => !prev)}
                  className="btn-teal px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  {showBlockForm ? <X className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
                  <span className="text-white">{showBlockForm ? 'Close Form' : 'Block Slot / Mark Leave'}</span>
                </button>
              </Card>

              {showBlockForm && (
                <Card>
                  <div className="flex items-center gap-2 mb-4">
                    <Ban className="w-5 h-5 text-[#007C88]" />
                    <h3 className="text-base font-extrabold text-[#173C4B]">
                      Block Slot / Mark Leave
                    </h3>
                  </div>

                  <form onSubmit={handleBlockSlot} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Date *
                        </label>
                        <input
                          type="date"
                          min={todayStr}
                          value={blockDate}
                          onChange={(e) => setBlockDate(e.target.value)}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                      </div>

                      <div>
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Time Slot
                        </label>
                        <select
                          value={blockTimeSlot}
                          onChange={(e) => setBlockTimeSlot(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          {TIME_SLOTS.map((t) => (
                            <option key={t} value={t}>
                              {t === 'ALL' ? 'Full Day (All Slots)' : t}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Mode
                        </label>
                        <select
                          value={blockMode}
                          onChange={(e) => setBlockMode(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          <option value="all">Both (Online &amp; Offline)</option>
                          <option value="online">Online Only</option>
                          <option value="offline">Offline Only</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Department (Optional)
                        </label>
                        <select
                          value={blockDept}
                          onChange={(e) => setBlockDept(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          <option value="">All Departments</option>
                          {DEPARTMENTS.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                          <option value="VAARIS Fertility & IVF">VAARIS Fertility &amp; IVF</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                        Reason
                      </label>
                      <input
                        type="text"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        placeholder="e.g. Surgery / OT / Leave"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={blockingSlot}
                      className="btn-teal w-full py-3 rounded-full text-sm font-bold disabled:opacity-50"
                    >
                      {blockingSlot ? 'Blocking...' : 'Block Slot / Save Leave'}
                    </button>
                  </form>
                </Card>
              )}

              <div className="space-y-3 max-h-[62vh] overflow-y-auto pr-1">
                {blockedSlots.length === 0 ? (
                  <Card className="text-center py-10 text-sm text-[#6B8A8D]">
                    No blocked slots or leaves scheduled. All slots are currently open.
                  </Card>
                ) : (
                  blockedSlots.map((blk) => (
                    <Card key={blk.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-[#173C4B] inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#007C88]" />
                            {blk.date} · {blk.time_slot === 'ALL' ? 'Full Day' : blk.time_slot}
                          </span>
                          <span className="text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 uppercase">
                            {blk.mode}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B8A8D] mt-1">
                          {blk.department || 'All Departments'} — {blk.reason}
                          {blk.doctorName ? ` (by ${blk.doctorName})` : ''}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleUnblockSlot(blk.id)}
                        className="px-3.5 py-1.5 rounded-full border border-gray-200 text-xs font-bold text-[#173C4B] hover:border-emerald-400 hover:text-emerald-700 shrink-0 self-start sm:self-center"
                      >
                        Unblock
                      </button>
                    </Card>
                  ))
                )}
              </div>
            </div>
          ) : activeTab === 'medicines' ? (
            /* Admin Only: Medicine Catalog */
            isAdmin && (
              <div className="space-y-4">
                <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#173C4B]">
                      Hospital Medicine Catalog
                    </h2>
                    <p className="text-xs text-[#6B8A8D]">
                      Medicines added here appear automatically in the Doctor Rx modal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMedicineForm((prev) => !prev)}
                    className="btn-teal px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {showMedicineForm ? <X className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
                    <span className="text-white">{showMedicineForm ? 'Close Form' : 'Add Medicine'}</span>
                  </button>
                </Card>

                {showMedicineForm && (
                  <Card>
                    <form onSubmit={handleCreateMedicine} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <input
                          type="text"
                          value={medName}
                          onChange={(e) => setMedName(e.target.value)}
                          required
                          placeholder="Medicine Name (e.g. Paracetamol 500mg) *"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <select
                          value={medCategory}
                          onChange={(e) => setMedCategory(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          <option value="Tablet">Tablet</option>
                          <option value="Capsule">Capsule</option>
                          <option value="Syrup">Syrup</option>
                          <option value="Injection">Injection</option>
                          <option value="Ointment">Ointment</option>
                          <option value="Drops">Drops</option>
                        </select>
                        <input
                          type="text"
                          value={medDosage}
                          onChange={(e) => setMedDosage(e.target.value)}
                          placeholder="Default Dosage (e.g. 1-0-1)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <input
                          type="text"
                          value={medDuration}
                          onChange={(e) => setMedDuration(e.target.value)}
                          placeholder="Default Duration (e.g. 5 days)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                      </div>
                      <input
                        type="text"
                        value={medInstructions}
                        onChange={(e) => setMedInstructions(e.target.value)}
                        placeholder="Default Instructions (e.g. After food)"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                      />
                      <button
                        type="submit"
                        disabled={savingMed}
                        className="btn-teal w-full py-2.5 rounded-full text-xs sm:text-sm font-bold disabled:opacity-50"
                      >
                        {savingMed ? 'Saving...' : 'Save Medicine to Catalog'}
                      </button>
                    </form>
                  </Card>
                )}

                <div className="space-y-2.5 max-h-[62vh] overflow-y-auto pr-1">
                  {medicines.length === 0 ? (
                    <Card className="text-center py-10 text-sm text-[#6B8A8D]">
                      No medicines added yet. Click &ldquo;Add Medicine&rdquo; to populate the doctor catalog.
                    </Card>
                  ) : (
                    medicines.map((med) => (
                      <Card key={med.id} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Pill className="w-4 h-4 text-[#007C88] shrink-0" />
                            <h3 className="text-sm font-extrabold text-[#173C4B]">{med.name}</h3>
                            <span className="text-[0.65rem] font-bold px-2 py-0.5 rounded-full bg-[#E6F5F6] text-[#007C88]">
                              {med.category}
                            </span>
                          </div>
                          <p className="text-xs text-[#6B8A8D] mt-0.5">
                            {med.defaultDosage} · {med.defaultDuration} · {med.defaultInstructions}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMedicine(med.id)}
                          className="p-2 rounded-lg text-red-500 hover:bg-red-50 shrink-0"
                          title="Remove medicine"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )
          ) : activeTab === 'access' && isAdmin ? (
            /* Admin Only: Manage Doctors & User Access */
            <div className="space-y-4">
                <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[#173C4B]">
                      Doctors &amp; Access Control
                    </h2>
                    <p className="text-xs text-[#6B8A8D]">
                      Create doctor/staff logins and manage user permissions.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm((prev) => !prev)
                      setCreateMsg('')
                    }}
                    className="btn-purple px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {showCreateForm ? <X className="w-4 h-4 text-white" /> : <UserPlus className="w-4 h-4 text-white" />}
                    <span className="text-white">{showCreateForm ? 'Close Form' : 'Create Doctor Login'}</span>
                  </button>
                </Card>

                {showCreateForm && (
                  <Card>
                    <div className="flex items-center gap-2 mb-4">
                      <UserPlus className="w-5 h-5 text-[#680858]" />
                      <h3 className="text-base sm:text-lg font-extrabold text-[#173C4B]">
                        Add Doctor / Staff Login
                      </h3>
                    </div>

                    <form onSubmit={handleCreateAccount} className="space-y-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <input
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          required
                          placeholder="Full Name (e.g. Dr. R. Natarajan) *"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <input
                          type="tel"
                          value={newPhone}
                          onChange={(e) => setNewPhone(e.target.value)}
                          required
                          placeholder="10-Digit Phone Number *"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <input
                          type="email"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          placeholder="Email Address (optional)"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          minLength={6}
                          placeholder="Initial Password (min 6 chars) *"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                        />
                        <select
                          value={newRole}
                          onChange={(e) => setNewRole(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          <option value="doctor">Doctor</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>

                        <select
                          value={newSpeciality}
                          onChange={(e) => setNewSpeciality(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                        >
                          {DEPARTMENTS.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                          <option value="VAARIS Fertility & IVF">VAARIS Fertility &amp; IVF</option>
                          <option value="Administration">Administration</option>
                        </select>
                      </div>

                      {createMsg && (
                        <p className="text-xs font-bold text-emerald-700 bg-emerald-50 p-2.5 rounded-xl">
                          {createMsg}
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          onClick={() => setShowCreateForm(false)}
                          className="px-5 py-2.5 rounded-full border border-gray-200 text-xs sm:text-sm font-bold text-[#4A6568] hover:bg-gray-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={creating}
                          className="btn-purple flex-1 py-2.5 rounded-full text-xs sm:text-sm font-bold disabled:opacity-50"
                        >
                          {creating ? 'Creating...' : 'Create Login Account'}
                        </button>
                      </div>
                    </form>
                  </Card>
                )}

                <div className="space-y-3 max-h-[62vh] overflow-y-auto pr-1">
                  {users.map((u) => (
                    <Card key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Users className="w-4 h-4 text-[#007C88] shrink-0" />
                          <h3 className="text-sm font-extrabold text-[#173C4B]">{u.name}</h3>
                          <span
                            className={`text-[0.65rem] font-bold px-2 py-0.5 rounded-full uppercase ${
                              u.role === 'admin'
                                ? 'bg-[#F5EEF4] text-[#680858]'
                                : u.role === 'doctor'
                                ? 'bg-[#E6F5F6] text-[#007C88]'
                                : 'bg-gray-100 text-[#4A6568]'
                            }`}
                          >
                            {u.role}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B8A8D] mt-0.5 break-all">
                          {u.phone}
                          {u.email ? ` · ${u.email}` : ''}
                          {u.speciality ? ` · ${u.speciality}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          disabled={u.id === user?.id}
                          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-bold text-[#173C4B] bg-white disabled:opacity-50"
                        >
                          <option value="patient">Patient</option>
                          <option value="doctor">Doctor</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>

                        {u.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                            title="Delete account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
          ) : null}

          {activeTab === 'life_care_enquiries' && (
            <LifeCareEnquiriesTab
              enquiries={lifeCareEnquiries}
              staffUsers={users}
              isAdmin={isAdmin}
              onBookingCreated={loadData}
              onDeleted={(deletedId) =>
                setLifeCareEnquiries((prev) => prev.filter((item) => item.id !== deletedId))
              }
              onUpdated={(updated) =>
                setLifeCareEnquiries((prev) =>
                  prev.map((item) => (item.id === updated.id ? updated : item))
                )
              }
            />
          )}

          {activeTab === 'testimonials' && isAdmin && (
            <TestimonialsTab
              testimonials={testimonials}
              onRefresh={loadData}
            />
          )}
        </main>
      </section>

      {/* Clinical Consultation & Digital Prescription (Rx) Modal */}
      {consultBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setConsultBooking(null)}
        >
          <div
            className="bg-white w-full max-w-3xl rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-[#007C88] to-[#173C4B] text-white flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Clinical Consultation &amp; Digital Rx
                </h2>
                <p className="text-xs text-teal-100">
                  {consultBooking.patient_name} ({consultBooking.phone}) · {consultBooking.reference}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConsultBooking(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-sm">
              {/* Patient Details Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#F4F9F9] border border-[#CBE7EA] text-xs text-[#173C4B]">
                <div className="space-y-1">
                  <p><strong>Patient:</strong> {consultBooking.patient_name}</p>
                  <p><strong>Phone:</strong> {consultBooking.phone}</p>
                  {consultBooking.email && <p><strong>Email:</strong> {consultBooking.email}</p>}
                </div>
                <div className="space-y-1">
                  <p><strong>Department:</strong> {consultBooking.department || consultBooking.test_name}</p>
                  <p><strong>Slot:</strong> {consultBooking.booking_date} · {consultBooking.time_slot}</p>
                  <p><strong>Mode:</strong> {consultBooking.booking_mode === 'online' ? 'Online Video Consult' : 'Offline Hospital Visit'}</p>
                </div>
              </div>

              {/* Vitals */}
              <div>
                <label className="block text-xs font-bold uppercase text-[#007C88] mb-2">
                  Patient Vitals
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    value={vitals.bp}
                    onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
                    placeholder="BP (120/80)"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <input
                    type="text"
                    value={vitals.pulse}
                    onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
                    placeholder="Pulse (72 bpm)"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <input
                    type="text"
                    value={vitals.temp}
                    onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
                    placeholder="Temp (98.6 F)"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <input
                    type="text"
                    value={vitals.spo2}
                    onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
                    placeholder="SpO2 (99%)"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                  <input
                    type="text"
                    value={vitals.weight}
                    onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
                    placeholder="Weight (kg)"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>
              </div>

              {/* Symptoms & Diagnosis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#173C4B] mb-1">
                    Chief Complaints / Symptoms
                  </label>
                  <textarea
                    rows="2"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    placeholder="Patient symptoms..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#173C4B] mb-1">
                    Diagnosis
                  </label>
                  <textarea
                    rows="2"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    placeholder="Clinical diagnosis..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm resize-none"
                  />
                </div>
              </div>

              {/* Prescribed Medications */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-bold uppercase text-[#680858]">
                    Medications (Rx)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowTouchPad((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#680858] bg-[#F5EEF4] px-3 py-1 rounded-full hover:bg-[#ecd9e9]"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      <span>{showTouchPad ? 'Hide Touch Pad' : 'Open Touch Writing Pad'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddMedicineRow}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#007C88] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Medicine</span>
                    </button>
                  </div>
                </div>

                {/* Admin Medicine Catalog Quick-Pick Chips */}
                {medicines.length > 0 && (
                  <div className="mb-3 p-3 rounded-2xl bg-[#F9FBFC] border border-gray-100">
                    <span className="block text-[0.65rem] font-bold uppercase tracking-wider text-[#6B8A8D] mb-1.5">
                      Hospital Medicine Catalog (Tap to Add)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {medicines.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleQuickPickMedicine(m)}
                          className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-gray-200 text-[#173C4B] hover:border-[#007C88] hover:text-[#007C88] transition-colors"
                        >
                          + {m.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <datalist id="admin-medicines-list">
                  {medicines.map((m) => (
                    <option key={m.id} value={m.name} />
                  ))}
                </datalist>

                <div className="space-y-2">
                  {medications.map((med, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        list="admin-medicines-list"
                        value={med.name}
                        onChange={(e) => {
                          const val = e.target.value
                          const matched = medicines.find(
                            (m) => m.name.toLowerCase() === val.toLowerCase()
                          )
                          if (matched) {
                            setMedications((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      name: matched.name,
                                      dosage: matched.defaultDosage || row.dosage,
                                      duration: matched.defaultDuration || row.duration,
                                      instructions: matched.defaultInstructions || row.instructions,
                                    }
                                  : row
                              )
                            )
                          } else {
                            handleMedicineChange(idx, 'name', val)
                          }
                        }}
                        placeholder="Medicine name"
                        className="sm:col-span-4 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                      <input
                        type="text"
                        value={med.dosage}
                        onChange={(e) => handleMedicineChange(idx, 'dosage', e.target.value)}
                        placeholder="Dosage (1-0-1)"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                      <input
                        type="text"
                        value={med.duration}
                        onChange={(e) => handleMedicineChange(idx, 'duration', e.target.value)}
                        placeholder="Duration"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                      <input
                        type="text"
                        value={med.instructions}
                        onChange={(e) => handleMedicineChange(idx, 'instructions', e.target.value)}
                        placeholder="Instructions"
                        className="sm:col-span-3 px-3 py-2 rounded-xl border border-gray-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveMedicineRow(idx)}
                        className="sm:col-span-1 text-red-500 hover:text-red-700 p-1.5 flex justify-center"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Touch Writing Pad for Handwritten Medicines & Notes */}
              {showTouchPad && (
                <TouchRxPad value={handwrittenNote} onChange={setHandwrittenNote} />
              )}

              {/* Lab Tests, Advice & Follow-up */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#173C4B] mb-1">
                    Lab Tests Advised (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={labTestsText}
                    onChange={(e) => setLabTestsText(e.target.value)}
                    placeholder="e.g. CBC, Blood Sugar, Thyroid Profile"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#173C4B] mb-1">
                    Follow-Up Date (Optional)
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#173C4B] mb-1">
                  Clinical Advice &amp; Diet / Care Instructions
                </label>
                <textarea
                  rows="2"
                  value={advice}
                  onChange={(e) => setAdvice(e.target.value)}
                  placeholder="Rest, hydration, physiotherapy instructions..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm resize-none"
                />
              </div>

              {consultBooking.booking_mode === 'online' && (
                <div>
                  <label className="block text-xs font-bold uppercase text-[#680858] mb-1">
                    Video Consultation Room Link
                  </label>
                  <input
                    type="url"
                    value={videoLink}
                    onChange={(e) => setVideoLink(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  disabled={savingRx}
                  onClick={() => handleSaveConsultation('in_consultation')}
                  className="px-4 py-3 rounded-full border border-[#007C88] text-[#007C88] text-xs sm:text-sm font-bold hover:bg-[#E6F5F6] disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={savingRx}
                  onClick={() => handleSaveConsultation('completed', true)}
                  className="px-5 py-3 rounded-full bg-[#680858] hover:bg-[#800060] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-white" />
                  <span className="text-white">Save &amp; Print Rx</span>
                </button>
                <button
                  type="button"
                  disabled={savingRx}
                  onClick={() => handleSaveConsultation('completed')}
                  className="btn-teal flex-1 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span className="text-white">
                    {savingRx ? 'Saving...' : 'Save Rx & Complete'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Digital Prescription View Modal */}
      {rxBookingView && (
        <PrescriptionModal booking={rxBookingView} onClose={() => setRxBookingView(null)} />
      )}
    </div>
  )
}
