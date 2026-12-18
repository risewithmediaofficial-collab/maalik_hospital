import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Send,
  Ticket,
  User,
  Phone,
  Upload,
  X,
} from 'lucide-react'
import { Container, Badge, Card } from '../components/ui/index'
import FunnelHeader from '../components/layout/FunnelHeader'
import {
  fetchLifeCareQuestions,
  verifyLifeCareSession,
  submitLifeCareEnquiry,
} from '../services/bookingApi'
import {
  LIFE_CARE_SESSION_KEY,
  LIFE_CARE_USER_KEY,
} from './LifeCareHelpPage'

function getTodayDate() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function LifeCareQuestionnairePage() {
  const navigate = useNavigate()
  const [helpToken] = useState(() => sessionStorage.getItem(LIFE_CARE_SESSION_KEY) || '')
  const [verifiedUser, setVerifiedUser] = useState(() => {
    try {
      const raw = sessionStorage.getItem(LIFE_CARE_USER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [attachments, setAttachments] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null)

  useEffect(() => {
    let active = true

    if (!helpToken) {
      navigate('/life-care-help', { replace: true })
      return undefined
    }

    async function init() {
      try {
        const [sessionRes, configRes] = await Promise.all([
          verifyLifeCareSession(helpToken),
          fetchLifeCareQuestions(),
        ])
        if (!active) return
        setVerifiedUser(sessionRes.user)
        const list = configRes.questions || []
        setQuestions(list)
        const initial = {}
        for (const q of list) {
          initial[q.id] = ''
        }
        setAnswers(initial)
      } catch (err) {
        if (!active) return
        sessionStorage.removeItem(LIFE_CARE_SESSION_KEY)
        sessionStorage.removeItem(LIFE_CARE_USER_KEY)
        setError(err.message || 'Please complete OTP verification first.')
        setTimeout(() => {
          navigate('/life-care-help', { replace: true })
        }, 1200)
      } finally {
        if (active) setLoading(false)
      }
    }

    init()
    return () => {
      active = false
    }
  }, [helpToken, navigate])

  const questionMap = new Map(questions.map((q) => [q.id, q]))

  const isQuestionVisible = (q, currentAnswers) => {
    let cur = q
    const visited = new Set()
    while (cur?.conditionalOn?.questionId) {
      const parentId = cur.conditionalOn.questionId
      if (visited.has(parentId)) break
      visited.add(parentId)
      if (currentAnswers[parentId] !== cur.conditionalOn.equals) {
        return false
      }
      cur = questionMap.get(parentId)
    }
    return true
  }

  const visibleQuestions = questions.filter((q) => isQuestionVisible(q, answers))

  const handleAnswerChange = (id, value) => {
    setAnswers((prev) => {
      const next = { ...prev, [id]: value }
      for (const q of questions) {
        if (!isQuestionVisible(q, next)) {
          next[q.id] = ''
        }
      }
      return next
    })
  }

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    setError('')

    for (const file of files) {
      if (attachments.length >= 2) {
        setError('You can attach at most 2 files.')
        return
      }
      if (file.size > 2 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 2MB file size limit.`)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        setAttachments((prev) => {
          if (prev.length >= 2) return prev
          return [
            ...prev,
            {
              name: file.name,
              mimeType: file.type || 'application/octet-stream',
              dataUrl: String(reader.result || ''),
            },
          ]
        })
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    for (const q of visibleQuestions) {
      if (q.required && !String(answers[q.id] || '').trim()) {
        setError(`Please answer: "${q.label}"`)
        return
      }
    }

    setSubmitting(true)
    try {
      const res = await submitLifeCareEnquiry(helpToken, answers, attachments)
      setSubmittedEnquiry(res.enquiry)
      // Prevent duplicate submissions by clearing single-use OTP session token
      sessionStorage.removeItem(LIFE_CARE_SESSION_KEY)
      sessionStorage.removeItem(LIFE_CARE_USER_KEY)
    } catch (err) {
      setError(err.message || 'Failed to submit enquiry. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FBFC] flex flex-col overflow-x-hidden">
        <FunnelHeader currentStep={2} />
        <section className="py-16 flex-1 flex items-center justify-center">
          <div className="text-sm font-semibold text-[#4A6568]">
            Loading Life Care Help questionnaire...
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F9FBFC] flex flex-col overflow-x-hidden">
      <FunnelHeader currentStep={submittedEnquiry ? 3 : 2} />
      <section className="py-6 sm:py-10 flex-1">
      <Container>
        <div className="max-w-3xl mx-auto space-y-6">
          {submittedEnquiry ? (
            <Card className="p-6 sm:p-10 text-center space-y-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-full bg-[#EDF8F2] text-[#4B9B75] flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-1.5">
                <span className="inline-block bg-[#E6F5F6] text-[#007C88] text-xs font-extrabold px-3.5 py-1 rounded-full uppercase tracking-wider">
                  Submission Successful · Status: {submittedEnquiry.status}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#173C4B]">
                  Thank You, {submittedEnquiry.name}!
                </h1>
                <p className="text-sm text-[#4A6568]">
                  Your Life Care Help enquiry has been received by our hospital support team.
                </p>
              </div>

              <div className="max-w-md mx-auto rounded-2xl bg-[#F4F9F9] border-2 border-[#007C88]/30 p-5 space-y-2">
                <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[#6B8A8D] block">
                  Generated Ticket ID
                </span>
                <div className="flex items-center justify-center gap-2 text-2xl sm:text-3xl font-black text-[#007C88]">
                  <Ticket className="w-6 h-6 shrink-0" />
                  <span>{submittedEnquiry.ticketId}</span>
                </div>
                <p className="text-xs text-[#4A6568]">
                  Mobile: <strong>{submittedEnquiry.phone}</strong> · Submitted:{' '}
                  {new Date(submittedEnquiry.submittedAt).toLocaleString()}
                </p>
              </div>

              <div className="max-w-xl mx-auto text-left bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#173C4B]">
                  Submitted Responses Summary
                </h2>
                <div className="divide-y divide-gray-100 text-xs sm:text-sm">
                  {(submittedEnquiry.responses || []).map((item) => (
                    <div key={item.questionId} className="py-2">
                      <p className="font-semibold text-[#6B8A8D] text-xs">{item.questionText}</p>
                      <p className="font-bold text-[#173C4B] mt-0.5">
                        {item.answer || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  to="/life-care-help"
                  className="btn-teal px-7 py-3 rounded-full text-sm font-bold text-white"
                >
                  Submit Another Enquiry
                </Link>
                <Link
                  to="/"
                  className="px-6 py-3 rounded-full border border-gray-200 bg-white text-sm font-bold text-[#173C4B] hover:border-[#007C88]"
                >
                  Back to Hospital Home
                </Link>
              </div>
            </Card>
          ) : (
            <>
              <div className="text-center space-y-2">
                <Badge variant="primary" className="mx-auto">
                  <ClipboardList className="w-3.5 h-3.5 text-[#007C88]" />
                  <span>Step 2 · Hospital Questionnaire</span>
                </Badge>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#173C4B]">
                  Life Care Help <span className="text-[#007C88]">Enquiry Form</span>
                </h1>
                <p className="text-xs sm:text-sm text-[#4A6568]">
                  Complete the questions below to generate your priority support ticket.
                </p>
              </div>

              {verifiedUser && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#EDF8F2] border border-emerald-200 text-xs sm:text-sm text-[#173C4B]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#336e52]">
                      <ShieldCheck className="w-4 h-4" />
                      OTP Verified
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <User className="w-3.5 h-3.5 text-[#007C88]" />
                      {verifiedUser.name}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone className="w-3.5 h-3.5 text-[#007C88]" />
                      {verifiedUser.phone}
                    </span>
                  </div>
                  <Link
                    to="/life-care-help"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#007C88] hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Start Over</span>
                  </Link>
                </div>
              )}

              <Card className="p-5 sm:p-8">
                {error && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  {visibleQuestions.map((q, idx) => (
                    <div key={q.id} className="space-y-1.5 min-w-0">
                      <label className="block text-xs sm:text-sm font-bold text-[#173C4B]">
                        {idx + 1}. {q.label}{' '}
                        {q.required && <span className="text-red-500">*</span>}
                      </label>

                      {q.type === 'select' && (
                        <select
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          required={q.required}
                          className="w-full max-w-full min-w-0 px-3.5 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        >
                          <option value="">
                            {q.placeholder || 'Select an option'}
                          </option>
                          {(q.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}

                      {q.type === 'radio' && (
                        <div className="flex flex-wrap gap-3 pt-1">
                          {(q.options || []).map((opt) => {
                            const selected = answers[q.id] === opt
                            return (
                              <label
                                key={opt}
                                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer transition-all ${
                                  selected
                                    ? 'border-[#007C88] bg-[#E6F5F6] text-[#007C88]'
                                    : 'border-gray-200 bg-white text-[#173C4B] hover:border-gray-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={q.id}
                                  value={opt}
                                  checked={selected}
                                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                                  className="accent-[#007C88]"
                                />
                                <span>{opt}</span>
                              </label>
                            )
                          })}
                        </div>
                      )}

                      {q.type === 'date' && (
                        <input
                          type="date"
                          min={getTodayDate()}
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          required={q.required}
                          className="w-full sm:max-w-xs px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      )}

                      {q.type === 'textarea' && (
                        <textarea
                          rows={3}
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          required={q.required}
                          placeholder={q.placeholder || 'Enter your response...'}
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      )}

                      {q.type === 'text' && (
                        <input
                          type="text"
                          value={answers[q.id] || ''}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          required={q.required}
                          placeholder={q.placeholder || 'Enter your answer...'}
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white focus:outline-none focus:border-[#007C88]"
                        />
                      )}
                    </div>
                  ))}

                  {/* Optional Prescription / Lab Report Upload */}
                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <label className="block text-xs sm:text-sm font-bold text-[#173C4B]">
                      Attach Previous Prescription / Lab Report (Optional, max 2 files, 2MB each)
                    </label>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#007C88] bg-[#F4F9F9] text-xs font-bold text-[#007C88] cursor-pointer hover:bg-[#E6F5F6] transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>Upload Image or PDF</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        multiple
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>

                    {attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {attachments.map((file, idx) => (
                          <span
                            key={`${file.name}-${idx}`}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E6F5F6] text-[#173C4B] text-xs font-semibold"
                          >
                            <span className="max-w-[180px] truncate">{file.name}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setAttachments((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="text-red-500 hover:text-red-700"
                              aria-label={`Remove ${file.name}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-teal w-full py-3.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                    >
                      <Send className="w-4 h-4 text-white" />
                      <span className="text-white">
                        {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry & Generate Ticket'}
                      </span>
                    </button>
                  </div>
                </form>
              </Card>
            </>
          )}
        </div>
      </Container>
      </section>
    </div>
  )
}
