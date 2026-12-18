import { useState, useEffect } from 'react'
import {
  Search,
  Ticket,
  Phone,
  Clock,
  ChevronDown,
  ChevronUp,
  Save,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Download,
  CalendarPlus,
  Paperclip,
  MessageCircle,
  Plus,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { Card } from '../ui/index'
import {
  updateAdminLifeCareEnquiry,
  deleteAdminLifeCareEnquiry,
  convertAdminEnquiryToBooking,
  fetchAdminLifeCareQuestions,
  createAdminLifeCareQuestion,
  updateAdminLifeCareQuestion,
  deleteAdminLifeCareQuestion,
} from '../../services/bookingApi'

const STATUS_OPTIONS = ['New', 'In Progress', 'Resolved']
const SLA_THRESHOLD_MS = 2 * 60 * 60 * 1000 // 2 hours

function statusBadgeClass(status) {
  if (status === 'Resolved') return 'bg-[#EDF8F2] text-[#336e52] border-emerald-200'
  if (status === 'In Progress') return 'bg-amber-50 text-amber-800 border-amber-200'
  return 'bg-[#E6F5F6] text-[#007C88] border-[#CBE7EA]'
}

function isSlaPending(item) {
  if (item.status !== 'New') return false
  const created = new Date(item.submittedAt || item.createdAt).getTime()
  return Number.isFinite(created) && Date.now() - created > SLA_THRESHOLD_MS
}

function escapeCsv(val) {
  const s = String(val ?? '')
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export default function LifeCareEnquiriesTab({
  enquiries = [],
  staffUsers = [],
  isAdmin = true,
  onUpdated,
  onDeleted,
  onBookingCreated,
}) {
  const [subTab, setSubTab] = useState('enquiries') // 'enquiries' | 'questions'
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [expandedId, setExpandedId] = useState('')
  const [drafts, setDrafts] = useState({})
  const [savingId, setSavingId] = useState('')
  const [convertingId, setConvertingId] = useState('')
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // Dynamic Questions Manager state
  const [questions, setQuestions] = useState([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [newQLabel, setNewQLabel] = useState('')
  const [newQType, setNewQType] = useState('text')
  const [newQOptions, setNewQOptions] = useState('')
  const [newQRequired, setNewQRequired] = useState(true)
  const [creatingQ, setCreatingQ] = useState(false)

  useEffect(() => {
    if (subTab !== 'questions') return
    setQuestionsLoading(true)
    fetchAdminLifeCareQuestions()
      .then((res) => setQuestions(res.questions || []))
      .catch((err) =>
        setFeedback({ type: 'error', text: err.message || 'Failed to load questions.' })
      )
      .finally(() => setQuestionsLoading(false))
  }, [subTab])

  const filtered = enquiries.filter((item) => {
    if (statusFilter && item.status !== statusFilter) return false
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      const hay = `${item.name} ${item.phone} ${item.ticketId} ${item.assignedTo || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const toggleExpand = (item) => {
    if (expandedId === item.id) {
      setExpandedId('')
      return
    }
    setExpandedId(item.id)
    setDrafts((prev) => ({
      ...prev,
      [item.id]: prev[item.id] || {
        status: item.status || 'New',
        remarks: item.remarks || '',
        assignedTo: item.assignedTo || '',
      },
    }))
  }

  const updateDraft = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field]: value,
      },
    }))
  }

  const handleSave = async (item) => {
    const draft = drafts[item.id] || {
      status: item.status,
      remarks: item.remarks || '',
      assignedTo: item.assignedTo || '',
    }
    setSavingId(item.id)
    setFeedback({ type: '', text: '' })
    try {
      const res = await updateAdminLifeCareEnquiry(item.id, {
        status: draft.status,
        remarks: draft.remarks,
        assignedTo: draft.assignedTo,
      })
      onUpdated?.(res.enquiry)
      setFeedback({
        type: 'success',
        text: `Updated ticket ${item.ticketId} (${res.enquiry.status}).`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to update enquiry.',
      })
    } finally {
      setSavingId('')
    }
  }

  const handleConvert = async (item) => {
    setConvertingId(item.id)
    setFeedback({ type: '', text: '' })
    try {
      const res = await convertAdminEnquiryToBooking(item.id, {
        doctorName: drafts[item.id]?.assignedTo || item.assignedTo || undefined,
      })
      onUpdated?.(res.enquiry)
      onBookingCreated?.()
      setFeedback({
        type: 'success',
        text: `Converted ${item.ticketId} into Appointment ${res.booking.reference} (${res.booking.booking_date} · ${res.booking.time_slot}).`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Could not convert enquiry to appointment.',
      })
    } finally {
      setConvertingId('')
    }
  }

  const handleDeleteEnquiry = async (item) => {
    if (!window.confirm(`Delete enquiry ${item.ticketId} (${item.name})?`)) return
    setFeedback({ type: '', text: '' })
    try {
      await deleteAdminLifeCareEnquiry(item.id)
      onDeleted?.(item.id)
      setFeedback({ type: 'success', text: `Deleted enquiry ${item.ticketId}.` })
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete enquiry.' })
    }
  }

  const handleExportCsv = () => {
    const headers = [
      'Ticket ID',
      'Submitted At',
      'Name',
      'Mobile',
      'Status',
      'Assigned To',
      'Booking Ref',
      'Remarks',
      'Responses',
    ]
    const rows = filtered.map((item) => [
      item.ticketId,
      new Date(item.submittedAt || item.createdAt).toLocaleString(),
      item.name,
      item.phone,
      item.status,
      item.assignedTo || '',
      item.convertedBookingRef || '',
      item.remarks || '',
      (item.responses || []).map((r) => `${r.questionText}: ${r.answer}`).join(' | '),
    ])
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `life-care-enquiries-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCreateQuestion = async (e) => {
    e.preventDefault()
    if (!newQLabel.trim()) return
    setCreatingQ(true)
    setFeedback({ type: '', text: '' })
    try {
      const res = await createAdminLifeCareQuestion({
        label: newQLabel.trim(),
        type: newQType,
        options: newQOptions,
        required: newQRequired,
      })
      setQuestions((prev) => [...prev, res.question])
      setNewQLabel('')
      setNewQOptions('')
      setFeedback({ type: 'success', text: 'New question added to Life Care Help form.' })
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to add question.' })
    } finally {
      setCreatingQ(false)
    }
  }

  const handleToggleQuestion = async (q, field) => {
    try {
      const res = await updateAdminLifeCareQuestion(q._id, { [field]: !q[field] })
      setQuestions((prev) => prev.map((item) => (item._id === q._id ? res.question : item)))
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update question.' })
    }
  }

  const handleDeleteQuestion = async (q) => {
    try {
      await deleteAdminLifeCareQuestion(q._id)
      setQuestions((prev) => prev.filter((item) => item._id !== q._id))
      setFeedback({ type: 'success', text: `Deleted question "${q.label}".` })
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to delete question.' })
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#173C4B]">
              {isAdmin ? 'Life Care Help – Enquiries' : 'My Care Tickets'}
            </h2>
            <p className="text-xs text-[#6B8A8D] mt-0.5">
              {isAdmin
                ? 'Manage patient enquiries, assign doctors, export CSV, and convert to appointments.'
                : 'View and update Life Care Help tickets assigned to you.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('enquiries')}
              className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                subTab === 'enquiries'
                  ? 'bg-[#007C88] text-white shadow-xs'
                  : 'bg-gray-100 text-[#4A6568] hover:text-[#173C4B]'
              }`}
            >
              Enquiries ({enquiries.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setSubTab('questions')}
                className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all ${
                  subTab === 'questions'
                    ? 'bg-[#680858] text-white shadow-xs'
                    : 'bg-gray-100 text-[#4A6568] hover:text-[#173C4B]'
                }`}
              >
                Manage Questions
              </button>
            )}
            {subTab === 'enquiries' && filtered.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#007C88] text-[#007C88] hover:bg-[#E6F5F6] text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        {subTab === 'enquiries' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, mobile, Ticket ID (LCH-...), or assignee..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] focus:outline-none focus:border-[#007C88]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}
      </Card>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-2xl border text-xs sm:text-sm flex items-center gap-2 ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#EDF8F2] border-emerald-200 text-[#336e52]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {subTab === 'questions' ? (
        <div className="space-y-4">
          <Card>
            <h3 className="text-sm font-extrabold text-[#173C4B] mb-3">
              Add New Dynamic Question
            </h3>
            <form onSubmit={handleCreateQuestion} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newQLabel}
                  onChange={(e) => setNewQLabel(e.target.value)}
                  placeholder="Question text..."
                  required
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                />
                <select
                  value={newQType}
                  onChange={(e) => setNewQType(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
                >
                  <option value="text">Short Text</option>
                  <option value="textarea">Long Text</option>
                  <option value="select">Dropdown Select</option>
                  <option value="radio">Radio Buttons</option>
                  <option value="date">Date Picker</option>
                </select>
              </div>
              {(newQType === 'select' || newQType === 'radio') && (
                <input
                  type="text"
                  value={newQOptions}
                  onChange={(e) => setNewQOptions(e.target.value)}
                  placeholder="Comma-separated options (e.g. Yes, No, Maybe)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#173C4B]">
                  <input
                    type="checkbox"
                    checked={newQRequired}
                    onChange={(e) => setNewQRequired(e.target.checked)}
                    className="accent-[#007C88]"
                  />
                  <span>Required Question</span>
                </label>
                <button
                  type="submit"
                  disabled={creatingQ}
                  className="btn-purple px-5 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{creatingQ ? 'Adding...' : 'Add Question'}</span>
                </button>
              </div>
            </form>
          </Card>

          <Card className="space-y-2.5">
            <h3 className="text-sm font-extrabold text-[#173C4B]">
              Active &amp; Configured Questions ({questions.length})
            </h3>
            {questionsLoading ? (
              <p className="text-xs text-[#6B8A8D]">Loading questions...</p>
            ) : (
              questions.map((q, idx) => (
                <div
                  key={q._id}
                  className="p-3 rounded-xl border border-gray-200 bg-[#F9FBFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#173C4B]">
                      {idx + 1}. {q.label}
                    </p>
                    <p className="text-[0.7rem] text-[#6B8A8D]">
                      Type: <strong>{q.type}</strong> ·{' '}
                      {q.required ? 'Required' : 'Optional'}
                      {q.options?.length ? ` · Options: ${q.options.join(', ')}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleQuestion(q, 'active')}
                      className={`px-3 py-1 rounded-full text-[0.7rem] font-bold border ${
                        q.active
                          ? 'bg-[#EDF8F2] text-[#336e52] border-emerald-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {q.active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleQuestion(q, 'required')}
                      className="px-3 py-1 rounded-full text-[0.7rem] font-bold border border-gray-200 bg-white text-[#173C4B]"
                    >
                      {q.required ? 'Required' : 'Optional'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                      title="Delete question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      ) : filtered.length === 0 ? (
        <Card className="text-center py-10 text-sm text-[#6B8A8D]">
          No Life Care Help enquiries match your search.
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isExpanded = expandedId === item.id
            const pendingSla = isSlaPending(item)
            const draft = drafts[item.id] || {
              status: item.status || 'New',
              remarks: item.remarks || '',
              assignedTo: item.assignedTo || '',
            }
            const waText = encodeURIComponent(
              `Hello ${item.name}, this is Malik Life Care Hospital regarding your Life Care Help ticket ${item.ticketId}.`
            )

            return (
              <Card
                key={item.id}
                className={`p-4 sm:p-5 space-y-3 ${
                  pendingSla ? 'border-amber-300 bg-amber-50/20' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#007C88] bg-[#E6F5F6] px-2.5 py-0.5 rounded-full">
                        <Ticket className="w-3 h-3" />
                        {item.ticketId}
                      </span>
                      <span
                        className={`text-[0.65rem] font-extrabold px-2.5 py-0.5 rounded-full border uppercase ${statusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                      {pendingSla && (
                        <span className="inline-flex items-center gap-1 text-[0.65rem] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                          <AlertTriangle className="w-3 h-3" />
                          Pending &gt;2h
                        </span>
                      )}
                      {item.assignedTo && (
                        <span className="text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full bg-[#F5EEF4] text-[#680858]">
                          Assigned: {item.assignedTo}
                        </span>
                      )}
                      {item.convertedBookingRef && (
                        <span className="text-[0.65rem] font-bold px-2.5 py-0.5 rounded-full bg-[#EDF8F2] text-[#336e52]">
                          Appt: {item.convertedBookingRef}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold text-[#173C4B] truncate">
                      {item.name}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A6568]">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Phone className="w-3.5 h-3.5 text-[#007C88]" />
                        {item.phone}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#6B8A8D]" />
                        {new Date(item.submittedAt || item.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`tel:${item.phone}`}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-gray-200 bg-white hover:border-[#007C88] text-xs font-bold text-[#173C4B]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#007C88]" />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/91${item.phone}?text=${waText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-full border border-emerald-200 bg-[#EDF8F2] text-xs font-bold text-[#336e52]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => toggleExpand(item)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 bg-white hover:border-[#007C88] text-xs font-bold text-[#173C4B]"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'View & Manage'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEnquiry(item)}
                        className="p-2 rounded-full text-red-500 hover:bg-red-50 border border-red-100"
                        title="Delete enquiry"
                        aria-label={`Delete enquiry ${item.ticketId}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {item.remarks && !isExpanded && (
                  <p className="text-xs text-[#4A6568] bg-[#F9FBFC] border border-gray-100 rounded-xl px-3 py-2 flex items-start gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#680858] shrink-0 mt-0.5" />
                    <span>
                      <strong>Remarks:</strong> {item.remarks}
                    </span>
                  </p>
                )}

                {isExpanded && (
                  <div className="pt-3 border-t border-gray-100 space-y-4">
                    <div className="rounded-2xl bg-[#F9FBFC] border border-gray-100 p-4 space-y-2.5">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#007C88]">
                        Questionnaire Responses
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {(item.responses || []).map((resp) => (
                          <div
                            key={resp.questionId}
                            className="bg-white rounded-xl border border-gray-100 p-3"
                          >
                            <p className="font-semibold text-[#6B8A8D]">
                              {resp.questionText}
                            </p>
                            <p className="font-bold text-[#173C4B] mt-1 break-words">
                              {resp.answer || '—'}
                            </p>
                          </div>
                        ))}
                      </div>

                      {item.attachments?.length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <span className="text-[0.7rem] font-bold uppercase text-[#173C4B] block">
                            Patient Attachments
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {item.attachments.map((att, idx) => (
                              <a
                                key={`${att.name}-${idx}`}
                                href={att.dataUrl}
                                download={att.name}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#CBE7EA] text-xs font-bold text-[#007C88] hover:bg-[#E6F5F6]"
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                                <span>{att.name}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-start">
                      <div>
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Ticket Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) => updateDraft(item.id, 'status', e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-bold text-[#173C4B] bg-white"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isAdmin && (
                        <div>
                          <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                            Assign Doctor / Staff
                          </label>
                          <select
                            value={draft.assignedTo || ''}
                            onChange={(e) => updateDraft(item.id, 'assignedTo', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm font-bold text-[#173C4B] bg-white"
                          >
                            <option value="">Unassigned</option>
                            {staffUsers
                              .filter((u) => u.role === 'doctor' || u.role === 'admin' || u.role === 'staff')
                              .map((u) => (
                                <option key={u.id} value={u.name}>
                                  {u.name} ({u.role})
                                </option>
                              ))}
                          </select>
                        </div>
                      )}

                      <div className="sm:col-span-2">
                        <label className="block text-[0.7rem] font-bold uppercase text-[#173C4B] mb-1">
                          Internal Remarks
                        </label>
                        <textarea
                          rows={2}
                          value={draft.remarks}
                          onChange={(e) => updateDraft(item.id, 'remarks', e.target.value)}
                          placeholder="Add internal coordination notes or follow-up remarks..."
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[0.7rem] text-[#6B8A8D]">
                        {item.updatedBy
                          ? `Last updated by ${item.updatedBy} · ${new Date(
                              item.updatedAt
                            ).toLocaleString()}`
                          : 'Not yet reviewed by admin'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.convertedBookingRef && (
                          <button
                            type="button"
                            onClick={() => handleConvert(item)}
                            disabled={convertingId === item.id}
                            className="btn-purple px-4 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            <span>
                              {convertingId === item.id
                                ? 'Converting...'
                                : 'Convert to Appointment'}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSave(item)}
                          disabled={savingId === item.id}
                          className="btn-teal px-5 py-2 rounded-full text-xs font-bold text-white inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>
                            {savingId === item.id ? 'Saving...' : 'Save Status & Remarks'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
