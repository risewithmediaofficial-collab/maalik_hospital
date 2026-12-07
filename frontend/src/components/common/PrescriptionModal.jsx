import { X, Printer, Stethoscope, Pill, FlaskConical, Calendar, PenTool } from 'lucide-react'
import { HOSPITAL } from '../../data/constants'

export default function PrescriptionModal({ booking, onClose }) {
  if (!booking || !booking.consultation) return null

  const c = booking.consultation
  const meds = c.medications || []
  const labs = c.labTests || []
  const vitals = c.vitals || {}

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col print:shadow-none print:max-h-none print:rounded-none print:w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#007C88] to-[#173C4B] text-white flex items-center justify-between print:bg-white print:text-[#173C4B] print:border-b print:border-gray-300">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="w-5 h-5 text-teal-200 print:text-[#007C88]" />
            <div>
              <h2 className="text-base font-extrabold text-white print:text-[#173C4B] leading-tight">
                {HOSPITAL.name} — Digital Prescription (Rx)
              </h2>
              <p className="text-[0.7rem] text-teal-100 print:text-gray-600">
                {HOSPITAL.address} · Ph: {HOSPITAL.phone} · Ref: {booking.reference}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold text-white"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
              aria-label="Close prescription"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#173C4B] print:overflow-visible">
          {/* Patient & Doctor Header */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#F9FBFC] border border-gray-100 text-xs">
            <div className="space-y-1">
              <p><strong>Patient Name:</strong> {booking.patient_name}</p>
              <p><strong>Phone:</strong> {booking.phone}</p>
              {booking.email && <p><strong>Email:</strong> {booking.email}</p>}
              <p><strong>Date &amp; Slot:</strong> {booking.booking_date} · {booking.time_slot}</p>
            </div>
            <div className="space-y-1">
              <p><strong>Doctor:</strong> {c.doctorName || booking.doctor_name || 'Duty Specialist'}</p>
              <p><strong>Department:</strong> {booking.department || booking.test_name}</p>
              <p><strong>Mode:</strong> {booking.booking_mode === 'online' ? 'Online Video Consult' : 'Offline Hospital Visit'}</p>
              <p><strong>Reference:</strong> {booking.reference}</p>
            </div>
          </div>

          {/* Vitals */}
          {(vitals.bp || vitals.pulse || vitals.temp || vitals.spo2 || vitals.weight) && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#007C88] mb-2">
                Recorded Vitals
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {vitals.bp && <div className="p-2.5 rounded-xl bg-[#E6F5F6]/50"><strong>BP:</strong> {vitals.bp}</div>}
                {vitals.pulse && <div className="p-2.5 rounded-xl bg-[#E6F5F6]/50"><strong>Pulse:</strong> {vitals.pulse}</div>}
                {vitals.temp && <div className="p-2.5 rounded-xl bg-[#E6F5F6]/50"><strong>Temp:</strong> {vitals.temp}</div>}
                {vitals.spo2 && <div className="p-2.5 rounded-xl bg-[#E6F5F6]/50"><strong>SpO2:</strong> {vitals.spo2}</div>}
                {vitals.weight && <div className="p-2.5 rounded-xl bg-[#E6F5F6]/50"><strong>Weight:</strong> {vitals.weight}</div>}
              </div>
            </div>
          )}

          {/* Symptoms & Diagnosis */}
          {(c.symptoms || c.diagnosis) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {c.symptoms && (
                <div className="p-3.5 rounded-2xl border border-gray-100 bg-white">
                  <span className="block text-[0.7rem] font-bold uppercase text-[#6B8A8D] mb-1">
                    Chief Complaints
                  </span>
                  <p className="text-xs sm:text-sm text-[#173C4B]">{c.symptoms}</p>
                </div>
              )}
              {c.diagnosis && (
                <div className="p-3.5 rounded-2xl border border-gray-100 bg-white">
                  <span className="block text-[0.7rem] font-bold uppercase text-[#007C88] mb-1">
                    Diagnosis
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-[#173C4B]">{c.diagnosis}</p>
                </div>
              )}
            </div>
          )}

          {/* Medications */}
          {meds.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#680858] mb-2 flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5" />
                <span>Prescribed Medications (Rx)</span>
              </h3>
              <div className="border border-gray-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F9FBFC] text-[#6B8A8D] uppercase text-[0.65rem]">
                    <tr>
                      <th className="px-3.5 py-2.5">Medicine</th>
                      <th className="px-3.5 py-2.5">Dosage</th>
                      <th className="px-3.5 py-2.5">Duration</th>
                      <th className="px-3.5 py-2.5">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {meds.map((m, idx) => (
                      <tr key={idx}>
                        <td className="px-3.5 py-2.5 font-bold text-[#173C4B]">{m.name}</td>
                        <td className="px-3.5 py-2.5">{m.dosage || '—'}</td>
                        <td className="px-3.5 py-2.5">{m.duration || '—'}</td>
                        <td className="px-3.5 py-2.5 text-[#4A6568]">{m.instructions || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Handwritten Touch Pad Rx & Notes */}
          {c.handwrittenNote && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#007C88] mb-2 flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5" />
                <span>Doctor&apos;s Handwritten Rx &amp; Notes</span>
              </h3>
              <div className="rounded-2xl border border-gray-200 bg-white p-2 overflow-hidden">
                <img
                  src={c.handwrittenNote}
                  alt="Doctor handwritten prescription and clinical notes"
                  className="w-full h-auto rounded-xl"
                />
              </div>
            </div>
          )}

          {/* Lab Tests Advised */}
          {labs.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#007C88] mb-2 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Investigations / Lab Tests Advised</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {labs.map((lab, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold px-3 py-1 rounded-full bg-[#E6F5F6] text-[#007C88]"
                  >
                    {lab}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Advice & Follow-up */}
          {(c.advice || c.followUpDate) && (
            <div className="p-4 rounded-2xl bg-[#FAF7FA] border border-purple-100 space-y-1.5 text-xs">
              {c.advice && (
                <p><strong>Doctor&apos;s Advice:</strong> {c.advice}</p>
              )}
              {c.followUpDate && (
                <p className="inline-flex items-center gap-1.5 font-bold text-[#680858]">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Follow-up Visit: {c.followUpDate}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
