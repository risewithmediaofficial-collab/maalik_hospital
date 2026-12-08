import { X, Printer, Pill, FlaskConical, Calendar, PenTool } from 'lucide-react'
import { HOSPITAL } from '../../data/constants'
import { MalikLogo } from './BrandLogo'

export default function PrescriptionModal({ booking, onClose }) {
  if (!booking || !booking.consultation) return null

  const c = booking.consultation
  const meds = c.medications || []
  const labs = c.labTests || []
  const vitals = c.vitals || {}

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs print:static print:inset-auto print:block print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        id="prescription-print-sheet"
        className="bg-white w-full max-w-2xl rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col print:shadow-none print:max-h-none print:rounded-none print:w-full print:max-w-none print:block"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Action Bar (Hidden in Print) */}
        <div className="px-4 sm:px-6 py-3 bg-[#173C4B] text-white flex items-center justify-between gap-2 print:hidden">
          <span className="text-xs sm:text-sm font-bold text-teal-100 truncate">
            Prescription Preview · {booking.reference}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#007C88] hover:bg-[#08919e] text-xs font-bold text-white shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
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

        {/* Printable Professional Prescription Sheet */}
        <div className="p-4 sm:p-8 overflow-y-auto space-y-5 text-sm text-[#173C4B] print:p-0 print:overflow-visible">
          {/* Hospital Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#007C88]">
            <MalikLogo />
            <div className="text-left sm:text-right text-[0.7rem] text-[#4A6568] leading-snug">
              <p className="font-extrabold text-xs text-[#173C4B]">{HOSPITAL.name}</p>
              <p>{HOSPITAL.address}</p>
              <p>
                Ph: <strong className="text-[#173C4B]">{HOSPITAL.phone}</strong> · {HOSPITAL.email}
              </p>
            </div>
          </div>

          {/* Patient & Consultation Metadata Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#F4F9F9] border border-[#CBE7EA] text-xs print:rounded-lg">
            <div className="space-y-1">
              <p>
                <span className="text-[#6B8A8D] font-semibold">Patient Name: </span>
                <strong className="text-[#173C4B]">{booking.patient_name}</strong>
              </p>
              <p>
                <span className="text-[#6B8A8D] font-semibold">Phone: </span>
                <strong>{booking.phone}</strong>
              </p>
              {booking.email && (
                <p>
                  <span className="text-[#6B8A8D] font-semibold">Email: </span>
                  <span>{booking.email}</span>
                </p>
              )}
              <p>
                <span className="text-[#6B8A8D] font-semibold">Reference ID: </span>
                <strong className="text-[#007C88]">{booking.reference}</strong>
              </p>
            </div>
            <div className="space-y-1">
              <p>
                <span className="text-[#6B8A8D] font-semibold">Consultant: </span>
                <strong>{c.doctorName || booking.doctor_name || 'Duty Specialist'}</strong>
              </p>
              <p>
                <span className="text-[#6B8A8D] font-semibold">Department: </span>
                <span>{booking.department || booking.test_name}</span>
              </p>
              <p>
                <span className="text-[#6B8A8D] font-semibold">Date &amp; Slot: </span>
                <strong>{booking.booking_date} · {booking.time_slot}</strong>
              </p>
              <p>
                <span className="text-[#6B8A8D] font-semibold">Mode: </span>
                <span className="uppercase font-bold">
                  {booking.booking_mode === 'online' ? 'Online Consultation' : 'Offline Hospital Visit'}
                </span>
              </p>
            </div>
          </div>

          {/* Vitals */}
          {(vitals.bp || vitals.pulse || vitals.temp || vitals.spo2 || vitals.weight) && (
            <div>
              <h3 className="text-[0.7rem] font-bold uppercase tracking-wider text-[#007C88] mb-2">
                Recorded Vitals
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                {vitals.bp && <div className="p-2 rounded-lg border border-gray-200 bg-[#F9FBFC]"><strong>BP:</strong> {vitals.bp}</div>}
                {vitals.pulse && <div className="p-2 rounded-lg border border-gray-200 bg-[#F9FBFC]"><strong>Pulse:</strong> {vitals.pulse}</div>}
                {vitals.temp && <div className="p-2 rounded-lg border border-gray-200 bg-[#F9FBFC]"><strong>Temp:</strong> {vitals.temp}</div>}
                {vitals.spo2 && <div className="p-2 rounded-lg border border-gray-200 bg-[#F9FBFC]"><strong>SpO2:</strong> {vitals.spo2}</div>}
                {vitals.weight && <div className="p-2 rounded-lg border border-gray-200 bg-[#F9FBFC]"><strong>Weight:</strong> {vitals.weight}</div>}
              </div>
            </div>
          )}

          {/* Symptoms & Diagnosis */}
          {(c.symptoms || c.diagnosis) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {c.symptoms && (
                <div className="p-3.5 rounded-xl border border-gray-200 bg-white">
                  <span className="block text-[0.65rem] font-bold uppercase text-[#6B8A8D] mb-1">
                    Chief Complaints / Symptoms
                  </span>
                  <p className="text-xs sm:text-sm text-[#173C4B]">{c.symptoms}</p>
                </div>
              )}
              {c.diagnosis && (
                <div className="p-3.5 rounded-xl border border-gray-200 bg-white">
                  <span className="block text-[0.65rem] font-bold uppercase text-[#007C88] mb-1">
                    Clinical Diagnosis
                  </span>
                  <p className="text-xs sm:text-sm font-bold text-[#173C4B]">{c.diagnosis}</p>
                </div>
              )}
            </div>
          )}

          {/* Medications */}
          {meds.length > 0 && (
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#680858] mb-2 flex items-center gap-1.5">
                <Pill className="w-3.5 h-3.5" />
                <span>&#8478; Prescribed Medications</span>
              </h3>
              <div className="border border-gray-200 rounded-xl overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead className="bg-[#F4F9F9] text-[#173C4B] uppercase text-[0.65rem] border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Medicine</th>
                      <th className="px-3 py-2">Dosage</th>
                      <th className="px-3 py-2">Duration</th>
                      <th className="px-3 py-2">Instructions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {meds.map((m, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 text-[#6B8A8D] font-bold">{idx + 1}</td>
                        <td className="px-3 py-2 font-bold text-[#173C4B]">{m.name}</td>
                        <td className="px-3 py-2">{m.dosage || '—'}</td>
                        <td className="px-3 py-2">{m.duration || '—'}</td>
                        <td className="px-3 py-2 text-[#4A6568]">{m.instructions || '—'}</td>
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
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#007C88] mb-2 flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5" />
                <span>Doctor&apos;s Handwritten Rx &amp; Clinical Notes</span>
              </h3>
              <div className="rounded-xl border border-gray-200 bg-white p-2 overflow-hidden">
                <img
                  src={c.handwrittenNote}
                  alt="Doctor handwritten prescription and clinical notes"
                  className="w-full h-auto rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Lab Tests Advised */}
          {labs.length > 0 && (
            <div>
              <h3 className="text-[0.7rem] font-bold uppercase tracking-wider text-[#007C88] mb-2 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Investigations / Lab Tests Advised</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {labs.map((lab, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-bold px-3 py-1 rounded-full bg-[#E6F5F6] text-[#007C88] border border-[#CBE7EA]"
                  >
                    {lab}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Advice & Follow-up */}
          {(c.advice || c.followUpDate) && (
            <div className="p-3.5 rounded-xl bg-[#FAF7FA] border border-purple-200 space-y-1.5 text-xs">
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

          {/* Signature & Footer */}
          <div className="pt-6 mt-4 border-t border-gray-200 flex items-end justify-between text-[0.7rem] text-[#6B8A8D]">
            <div>
              <p className="font-bold text-[#173C4B]">{HOSPITAL.name}</p>
              <p>24/7 Emergency &amp; Helpline: {HOSPITAL.phone}</p>
            </div>
            <div className="text-right">
              <div className="w-40 border-b border-gray-400 mb-1 ml-auto" />
              <p className="font-bold text-[#173C4B]">
                {c.doctorName || booking.doctor_name || 'Authorized Doctor'}
              </p>
              <p>Consultant Signature</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
