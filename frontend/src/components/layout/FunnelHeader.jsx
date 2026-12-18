import { Link } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { Container } from '../ui/index'
import { MalikLogo } from '../common/BrandLogo'

const FUNNEL_STEPS = [
  { num: 1, label: 'Verify Mobile OTP' },
  { num: 2, label: 'Enquiry Form' },
  { num: 3, label: 'Ticket Confirmed' },
]

export default function FunnelHeader({ currentStep = 1 }) {
  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
      <Container>
        <div className="py-3 flex items-center justify-between gap-3">
          <Link to="/" className="shrink-0">
            <MalikLogo />
          </Link>

          {/* Compact Funnel Step Indicator */}
          <div className="hidden md:flex items-center gap-2">
            {FUNNEL_STEPS.map((step, idx) => {
              const isDone = currentStep > step.num
              const isActive = currentStep === step.num
              return (
                <div key={step.num} className="flex items-center gap-2">
                  <div
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#007C88] text-white shadow-2xs'
                        : isDone
                        ? 'bg-[#EDF8F2] text-[#336e52]'
                        : 'bg-gray-100 text-[#6B8A8D]'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[0.65rem] font-black">
                      {isDone ? <Check className="w-3 h-3" /> : step.num}
                    </span>
                    <span>{step.label}</span>
                  </div>
                  {idx < FUNNEL_STEPS.length - 1 && (
                    <span className="w-4 h-px bg-gray-200" aria-hidden="true" />
                  )}
                </div>
              )
            })}
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A6568] hover:text-[#007C88] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hospital Home</span>
          </Link>
        </div>

        {/* Mobile Funnel Progress Strip */}
        <div className="md:hidden pb-2.5 flex items-center justify-between gap-1.5">
          {FUNNEL_STEPS.map((step) => {
            const isDone = currentStep > step.num
            const isActive = currentStep === step.num
            return (
              <div
                key={step.num}
                className={`flex-1 text-center py-1 px-1.5 rounded-lg text-[0.65rem] font-bold truncate ${
                  isActive
                    ? 'bg-[#007C88] text-white'
                    : isDone
                    ? 'bg-[#EDF8F2] text-[#336e52]'
                    : 'bg-gray-100 text-[#6B8A8D]'
                }`}
              >
                {step.num}. {step.label}
              </div>
            )
          })}
        </div>
      </Container>
    </header>
  )
}
