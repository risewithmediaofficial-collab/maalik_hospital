import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Play, Film, ArrowUpRight, ArrowLeft } from 'lucide-react'
import { Container } from '../components/ui/index'
import { MalikLogo } from '../components/common/BrandLogo'
import { VIDEO_STORIES } from '../data/constants'
import { fetchPublicTestimonials } from '../services/bookingApi'

export default function TestimonialsPage() {
  const [stories, setStories] = useState(VIDEO_STORIES)
  const [activeCategory, setActiveCategory] = useState('All')

  useEffect(() => {
    let active = true
    fetchPublicTestimonials()
      .then((res) => {
        if (active && Array.isArray(res?.testimonials) && res.testimonials.length > 0) {
          setStories(res.testimonials)
        }
      })
      .catch(() => {
        // fallback to VIDEO_STORIES
      })
    return () => {
      active = false
    }
  }, [])

  const categories = ['All', ...Array.from(new Set(stories.map((s) => s.category).filter(Boolean)))]
  const visibleStories =
    activeCategory === 'All'
      ? stories
      : stories.filter((s) => s.category === activeCategory)

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-x-hidden">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <Container>
          <div className="py-3 flex items-center justify-between gap-3">
            <Link to="/" className="shrink-0">
              <MalikLogo />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A6568] hover:text-[#007C88] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hospital Home</span>
            </Link>
          </div>
        </Container>
      </header>

      {/* Header */}
      <section className="bg-gradient-hero py-10 sm:py-14 text-center">
        <Container>
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-1.5 bg-[#E6F5F6] text-[#007C88] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3">
              <Film className="w-3.5 h-3.5" />
              <span>Patient Video Reels</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#173C4B] leading-tight text-center">
              Patient <span className="text-[#007C88]">Testimonials</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#4A6568] leading-relaxed max-w-xl mx-auto text-justify text-justify-center">
              Select any reel below to open its dedicated story page and watch the patient experience.
            </p>
          </div>
        </Container>
      </section>

      {/* Instagram Reels Style 9:16 Grid (Videos are NOT shown open here; each opens on its own URL) */}
      <section className="py-10 sm:py-16 bg-white flex-1">
        <Container>
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all border ${
                    activeCategory === cat
                      ? 'bg-[#007C88] text-white border-[#007C88] shadow-xs'
                      : 'bg-white text-[#4A6568] border-gray-200 hover:border-[#007C88] hover:text-[#173C4B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            {visibleStories.map((story) => (
              <Link
                key={story.id}
                to={`/testimonials/${story.slug}`}
                className="group flex flex-col bg-[#F9FBFC] rounded-[26px] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 max-w-[340px] w-full mx-auto sm:max-w-none"
              >
                {/* 9:16 Instagram Reel Cover Ratio (No open video player) */}
                <div className="relative aspect-[9/16] w-full overflow-hidden bg-gradient-to-br from-[#071D22] via-[#0F323B] to-[#3B0933] flex flex-col justify-between p-4">
                  {/* Subtle Reel Grid Accent */}
                  <div className="absolute inset-0 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] [background-size:18px_18px] pointer-events-none" />

                  {/* Top Reels Bar */}
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 bg-black/45 backdrop-blur-md text-white text-[0.7rem] font-bold px-3 py-1 rounded-full tracking-wider uppercase">
                      <Film className="w-3 h-3 text-teal-300" />
                      Video {story.code}
                    </span>
                    <span className="bg-white/15 backdrop-blur-md text-white text-[0.65rem] font-semibold px-2.5 py-1 rounded-full">
                      9:16 Reel
                    </span>
                  </div>

                  {/* Center Play Icon */}
                  <div className="relative z-10 flex flex-col items-center justify-center my-auto">
                    <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-md border border-white/40 flex items-center justify-center text-white shadow-[0_0_25px_rgba(0,124,136,0.35)] group-hover:scale-110 group-hover:bg-[#007C88] group-hover:border-transparent transition-all duration-300">
                      <Play className="w-7 h-7 fill-white text-white translate-x-0.5" />
                    </div>
                    <span className="mt-2.5 text-[0.7rem] font-bold tracking-wider uppercase text-white/90 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full">
                      Open Video {story.code}
                    </span>
                  </div>

                  {/* Bottom Reel Caption Overlay */}
                  <div className="relative z-10 pt-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent -mx-4 -mb-4 px-4 pb-4">
                    <span className="inline-block text-[0.65rem] font-bold uppercase tracking-wider text-teal-300 mb-1">
                      {story.department}
                    </span>
                    <h2 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                      {story.title}
                    </h2>
                  </div>
                </div>

                {/* Video Description & Direct URL Footer */}
                <div className="p-4 flex flex-col flex-1 justify-between bg-white">
                  <p className="text-xs text-[#4A6568] leading-relaxed text-justify">
                    {story.description}
                  </p>
                  <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#007C88] group-hover:text-[#680858] transition-colors">
                    <span>/testimonials/{story.slug}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>
    </div>
  )
}
