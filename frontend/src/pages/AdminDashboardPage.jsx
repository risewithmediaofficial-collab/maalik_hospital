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
} from 'lucide-react'
import { Container, Badge, Card } from '../components/ui/index'
import { DEPARTMENTS } from '../data/constants'
import { useAuth } from '../context/AuthContext'
import {
  fetchAdminOverview,
  fetchAdminUsers,
  createAdminUser,
  updateAdminUserAccess,
  deleteAdminUser,
  updateBookingStatus,
} from '../services/bookingApi'

export default function AdminDashboardPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [activeTab, setActiveTab] = useState('bookings') // 'bookings' | 'access'
  const [stats, setStats] = useState({})
  const [bookings, setBookings] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Booking filters
  const [search, setSearch] = useState('')
  const [modeFilter, setModeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // New Doctor / Admin form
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
      const overview = await fetchAdminOverview()
      setStats(overview.stats || {})
      setBookings(overview.bookings || [])

      if (isAdmin) {
        const userRes = await fetchAdminUsers()
        setUsers(userRes.users || [])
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

  const handleBookingStatus = async (bookingId, status) => {
    try {
      await updateBookingStatus(bookingId, status)
      loadData()
    } catch (err) {
      setError(err.message || 'Could not update booking.')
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

  const filteredBookings = bookings.filter((b) => {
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
    <section className="py-10 sm:py-14 bg-[#F9FBFC] min-h-[80vh]">
      <Container>
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <Badge variant={isAdmin ? 'vaaris' : 'primary'} className="mb-2">
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-[#680858]" />
              ) : (
                <Stethoscope className="w-3.5 h-3.5 text-[#007C88]" />
              )}
              <span>{isAdmin ? 'Admin Access Control Portal' : 'Doctor Consultation Portal'}</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#173C4B]">
              Welcome, <span className="text-[#007C88]">{user?.name}</span>
            </h1>
            {user?.speciality && (
              <p className="text-xs sm:text-sm text-[#6B8A8D] mt-0.5">
                Department: {user.speciality}
              </p>
            )}
          </div>

          <div className="inline-flex p-1 rounded-full bg-white border border-gray-200 shadow-2xs self-start">
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'bookings'
                  ? 'bg-[#007C88] text-white'
                  : 'text-[#4A6568] hover:text-[#173C4B]'
              }`}
            >
              Slot Bookings ({bookings.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('access')}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'access'
                    ? 'bg-[#680858] text-white'
                    : 'text-[#4A6568] hover:text-[#173C4B]'
                }`}
              >
                Doctors &amp; Access ({users.length})
              </button>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <Card className="p-4">
            <span className="text-[0.7rem] font-bold uppercase text-[#6B8A8D]">Total Slots</span>
            <p className="text-2xl font-black text-[#173C4B] mt-1">{stats.totalBookings || 0}</p>
          </Card>
          <Card className="p-4">
            <span className="text-[0.7rem] font-bold uppercase text-[#680858]">Online Slots</span>
            <p className="text-2xl font-black text-[#680858] mt-1">{stats.onlineBookings || 0}</p>
          </Card>
          <Card className="p-4">
            <span className="text-[0.7rem] font-bold uppercase text-[#007C88]">Offline Slots</span>
            <p className="text-2xl font-black text-[#007C88] mt-1">{stats.offlineBookings || 0}</p>
          </Card>
          <Card className="p-4">
            <span className="text-[0.7rem] font-bold uppercase text-[#4B9B75]">
              {isAdmin ? 'Doctor Accounts' : 'Confirmed'}
            </span>
            <p className="text-2xl font-black text-[#4B9B75] mt-1">
              {isAdmin ? stats.doctorCount || 0 : stats.confirmedCount || 0}
            </p>
          </Card>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {activeTab === 'bookings' ? (
          <div className="space-y-5">
            {/* Filters */}
            <Card>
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
                  className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                >
                  <option value="">All Modes</option>
                  <option value="online">Online Only</option>
                  <option value="offline">Offline Only</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </Card>

            {/* Bookings List */}
            {loading ? (
              <Card className="text-center py-10 text-sm text-[#4A6568]">Loading bookings...</Card>
            ) : filteredBookings.length === 0 ? (
              <Card className="text-center py-10 text-sm text-[#6B8A8D]">No matching bookings found.</Card>
            ) : (
              <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
                {filteredBookings.map((b) => (
                  <Card key={b.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                          {b.status}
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
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {b.status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleBookingStatus(b.id, 'completed')}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#EDF8F2] text-[#4B9B75] text-xs font-bold hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Complete</span>
                        </button>
                      )}
                      {b.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleBookingStatus(b.id, 'cancelled')}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Admin Only: Manage Doctors & User Access */
          isAdmin && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Create Doctor / Admin Login */}
              <div className="lg:col-span-5">
                <Card>
                  <div className="flex items-center gap-2 mb-4">
                    <UserPlus className="w-5 h-5 text-[#680858]" />
                    <h2 className="text-lg font-extrabold text-[#173C4B]">
                      Add Doctor / Staff Login
                    </h2>
                  </div>

                  <form onSubmit={handleCreateAccount} className="space-y-3.5">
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

                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={newRole}
                        onChange={(e) => setNewRole(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                      >
                        <option value="doctor">Doctor</option>
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>

                      <select
                        value={newSpeciality}
                        onChange={(e) => setNewSpeciality(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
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

                    <button
                      type="submit"
                      disabled={creating}
                      className="btn-purple w-full py-3 rounded-full text-sm font-bold disabled:opacity-50"
                    >
                      {creating ? 'Creating...' : 'Create Login Account'}
                    </button>
                  </form>
                </Card>
              </div>

              {/* Right: All Users & Role Access Table */}
              <div className="lg:col-span-7 space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                {users.map((u) => (
                  <Card key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#007C88]" />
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
                      <p className="text-xs text-[#6B8A8D] mt-0.5">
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
          )
        )}
      </Container>
    </section>
  )
}
