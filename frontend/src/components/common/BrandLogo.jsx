import { Link } from 'react-router-dom'

/**
 * Official Malik Life Care Hospital Logo Component
 * Uses /images/Logo.jpg (standardized website header/footer branding)
 * Supports light mode (for dark backgrounds like footer) and responsive standard sizing.
 */
export function MalikLogo({ className = '', light = false, size = 'default' }) {
  // Industry-standard responsive logo heights for web:
  // - small: h-8 sm:h-9 (mobile badges / compact widgets)
  // - default: h-10 sm:h-12 md:h-13 (standard website header)
  // - large: h-12 sm:h-14 md:h-16 (footer / splash / hero brand displays)
  const sizeMap = {
    small: 'h-9 sm:h-10',
    default: 'h-12 sm:h-14 md:h-16',
    large: 'h-14 sm:h-16 md:h-20',
  }
  const heightClass = sizeMap[size] || sizeMap.default

  if (light) {
    // For dark backdrops (e.g., Footer bg-[#0D242D]):
    // Framed inside an elegant crisp white rounded badge ensuring 100% brand clarity & contrast
    return (
      <div
        className={`inline-flex items-center bg-white px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-sm transition-transform duration-200 hover:scale-[1.02] ${className}`}
      >
        <img
          src="/images/Logo.jpg"
          alt="Malik Life Care Hospital - Krishnagiri"
          className={`${heightClass} w-auto object-contain block`}
          loading="eager"
        />
      </div>
    )
  }

  // Standard Header / light background
  return (
    <div className={`flex items-center shrink-0 ${className}`}>
      <img
        src="/images/Logo.jpg"
        alt="Malik Life Care Hospital - Krishnagiri"
        className={`${heightClass} w-auto object-contain block transition-transform duration-200 hover:scale-[1.01]`}
        loading="eager"
      />
    </div>
  )
}

/**
 * VAARIS Fertility & IVF Logo Component
 * Specialized co-branded center at Malik Life Care Hospital
 * Uses /images/vaaris logo.png
 */
export function VaarisLogo({ className = '', light = false, size = 'default' }) {
  const sizeMap = {
    small: 'h-9 sm:h-10',
    default: 'h-11 sm:h-13 md:h-14',
    large: 'h-14 sm:h-16 md:h-20',
  }
  const heightClass = sizeMap[size] || sizeMap.default

  if (light) {
    return (
      <div
        className={`inline-flex items-center bg-white px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-sm transition-transform duration-200 hover:scale-[1.02] ${className}`}
      >
        <img
          src="/images/vaaris%20logo.png"
          alt="VAARIS Fertility & IVF - Boon to parenthood"
          className={`${heightClass} w-auto object-contain block`}
          loading="eager"
        />
      </div>
    )
  }

  return (
    <div className={`flex items-center shrink-0 ${className}`}>
      <img
        src="/images/vaaris%20logo.png"
        alt="VAARIS Fertility & IVF - Boon to parenthood"
        className={`${heightClass} w-auto object-contain block transition-transform duration-200 hover:scale-[1.02]`}
        loading="eager"
      />
    </div>
  )
}
