import { Link } from 'react-router-dom'
import { Phone, Mail, MapPin, Clock, ArrowRight, Heart } from 'lucide-react'
import { HOSPITAL } from '../../data/constants'
import { Container } from '../ui/index'
import { MalikLogo, VaarisLogo } from '../common/BrandLogo'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  const quickLinks = [
    { label: 'About Us', path: '/about' },
    { label: 'Our Doctors', path: '/doctors' },
    { label: 'Departments', path: '/departments' },
    { label: 'Facilities', path: '/facilities' },
    { label: 'Gallery', path: '/gallery' },
    { label: 'Contact Us', path: '/contact' },
  ]

  const patientLinks = [
    { label: 'Book Consultation Slot', path: '/book-appointment', externalTab: true },
    { label: 'Book Lab Test', path: '/lab-diagnostics' },
    { label: 'Patient Video Stories', path: '/testimonials' },
    { label: 'Specialist Doctors', path: '/doctors' },
    { label: 'Health Blog', path: '/blog' },
    { label: 'All 11 Specialities', path: '/departments' },
  ]

  return (
    <footer className="bg-[#0D242D] text-white">
      {/* Pre-Footer Action Banner */}
      <div className="bg-gradient-to-r from-[#007C88] via-[#07545B] to-[#680858] py-8 md:py-10">
        <Container>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-white">
                Need Immediate Medical Assistance?
              </h3>
              <p className="mt-1 text-teal-100 text-sm md:text-base">
                Our priority emergency teams and specialists are on standby 24/7 in Krishnagiri.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3 shrink-0">
              <Link
                to="/book-appointment"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-white text-[#173C4B] font-bold text-sm px-7 py-3.5 rounded-full hover:bg-gray-100 transition-all shadow-md active:scale-95 text-center whitespace-nowrap"
              >
                Book Slot Online
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href={`tel:${HOSPITAL.phone}`}
                className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold text-sm px-7 py-3.5 rounded-full transition-all shadow-md active:scale-95 text-center whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                Emergency Call: {HOSPITAL.phone}
              </a>
            </div>
          </div>
        </Container>
      </div>

      {/* Main Footer Content (Balanced 4-Column Layout) */}
      <div className="py-12 md:py-14">
        <Container>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Column 1: Brand & VAARIS Co-Brand (Span 4) */}
            <div className="lg:col-span-4 space-y-5">
              <div>
                <Link to="/" className="inline-block mb-3">
                  <MalikLogo light={true} size="large" />
                </Link>
                <p className="text-gray-300 text-sm leading-relaxed text-justify">
                  Patient-first multispeciality hospital in Krishnagiri. 50-bed modern facility built around ethical treatment, advanced diagnostics, and compassionate family care.
                </p>
              </div>

              {/* VAARIS Co-Brand Card */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                <VaarisLogo light={true} />
                <p className="text-xs text-purple-200/85 mt-2 leading-relaxed">
                  Specialized Centre for Advanced Fertility, Reproductive Medicine &amp; IVF.
                </p>
              </div>
            </div>

            {/* Column 2: Navigation (Span 2) */}
            <div className="lg:col-span-2">
              <h4 className="font-bold mb-4 tracking-wider uppercase text-xs text-[#80cdd2]">
                Navigation
              </h4>
              <ul className="space-y-2.5 text-sm">
                {quickLinks.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-gray-300 hover:text-white transition-colors flex items-center gap-2"
                    >
                      <ArrowRight className="w-3 h-3 text-[#007C88] shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Patient Services (Span 3) */}
            <div className="lg:col-span-3">
              <h4 className="font-bold mb-4 tracking-wider uppercase text-xs text-[#80cdd2]">
                Patient Services
              </h4>
              <ul className="space-y-2.5 text-sm">
                {patientLinks.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.path}
                      {...(link.externalTab
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                      className="text-gray-300 hover:text-white transition-colors flex items-center gap-2"
                    >
                      <ArrowRight className="w-3 h-3 text-[#007C88] shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Contact & Hours (Span 3) */}
            <div className="lg:col-span-3">
              <h4 className="font-bold mb-4 tracking-wider uppercase text-xs text-[#80cdd2]">
                Contact &amp; Location
              </h4>
              <div className="space-y-3.5 text-sm text-gray-300">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#80cdd2] shrink-0 mt-1" />
                  <span className="leading-relaxed">{HOSPITAL.address}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#80cdd2] shrink-0" />
                  <a href={`tel:${HOSPITAL.phone}`} className="hover:text-white transition-colors font-semibold">
                    {HOSPITAL.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#80cdd2] shrink-0" />
                  <a href={`mailto:${HOSPITAL.email}`} className="hover:text-white transition-colors break-all">
                    {HOSPITAL.email}
                  </a>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/20 text-xs text-emerald-300 font-semibold">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>24/7 Emergency &amp; Trauma</span>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10 py-5 bg-[#091B22]">
        <Container>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-400">
            <p>© {currentYear} Malik Life Care Hospital, Krishnagiri. All rights reserved.</p>
            <p className="flex flex-wrap items-center justify-center gap-1">
              Developed by{' '}
              <a
                href="https://risewithmedia.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#80cdd2] hover:text-white transition-colors"
              >
                risewithmedia.com
              </a>{' '}
              with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            </p>
          </div>
        </Container>
      </div>
    </footer>
  )
}
