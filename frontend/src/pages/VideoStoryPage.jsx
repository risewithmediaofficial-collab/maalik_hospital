import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  Check,
  Copy,
  Film,
  Play,
  Video,
} from 'lucide-react'
import { MalikLogo } from '../components/common/BrandLogo'
import { Container } from '../components/ui/index'
import { VIDEO_STORIES } from '../data/constants'
import { fetchPublicTestimonials } from '../services/bookingApi'

export default function VideoStoryPage() {
  const { videoSlug } = useParams()
  const [copied, setCopied] = useState(false)
  const [stories, setStories] = useState(VIDEO_STORIES)

  useEffect(() => {
    let active = true
    fetchPublicTestimonials()
      .then((res) => {
        if (active && Array.isArray(res?.testimonials) && res.testimonials.length > 0) {
          setStories(res.testimonials)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  // Match "video-01", "01", "video-1", or "1"
  const normalized = (videoSlug || '').toLowerCase().replace(/^video-/, '').padStart(2, '0')
  const currentIndex = stories.findIndex(
    (item) => item.slug === (videoSlug || '').toLowerCase() || item.code === normalized
  )

  const story = currentIndex >= 0 ? stories[currentIndex] : null
  const prevStory = currentIndex > 0 ? stories[currentIndex - 1] : null
  const nextStory =
    currentIndex >= 0 && currentIndex < stories.length - 1
      ? stories[currentIndex + 1]
      : null

  const handleCopyUrl = () => {
    if (typeof window === 'undefined') return
    navigator.clipboard?.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!story) {
    return (
      <section className="py-20 bg-white">
        <Container>
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 rounded-full bg-[#E6F5F6] text-[#007C88] flex items-center justify-center mx-auto mb-4">
              <Video className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#173C4B] mb-2">
              Video Story Not Found
            </h1>
            <p className="text-sm text-[#4A6568] mb-6">
              The requested video reel could not be found. Browse all patient video reels below.
            </p>
            <Link
              to="/testimonials"
              className="btn-teal inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to All Reels</span>
            </Link>
          </div>
        </Container>
      </section>
    )
  }

  const isDirectVideoFile =
    story.videoUrl && /\.(mp4|webm|ogg)(\?.*)?$/i.test(story.videoUrl)

  return (
    <div className="min-h-screen bg-gradient-hero flex flex-col overflow-x-hidden">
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

      <section className="py-10 sm:py-14 md:py-16 flex-1">
      <Container>
        {/* Top Back Link */}
        <div className="max-w-4xl mx-auto mb-6 flex items-center justify-between gap-4">
          <Link
            to="/testimonials"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#007C88] hover:text-[#07545B] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to All Video Reels</span>
          </Link>

          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-white text-[#173C4B] border border-gray-200 hover:border-[#007C88] transition-colors shadow-2xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#007C88]" />
                <span>Share Video {story.code}</span>
              </>
            )}
          </button>
        </div>

        {/* Main Reel Player + Description Layout */}
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: 9:16 Instagram Reel Player */}
          <div className="md:col-span-6 flex justify-center">
            <div className="relative aspect-[9/16] w-full max-w-[340px] rounded-[32px] overflow-hidden bg-[#071D22] shadow-2xl border-4 border-white">
              {story.videoUrl ? (
                isDirectVideoFile ? (
                  <video
                    src={story.videoUrl}
                    controls
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <iframe
                    src={story.videoUrl}
                    title={`Video ${story.code} - ${story.title}`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#071D22] via-[#0F323B] to-[#3B0933] flex flex-col justify-between p-6 text-white relative">
                  <div className="absolute inset-0 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] [background-size:18px_18px] pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 bg-black/45 backdrop-blur-md text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      <Film className="w-3.5 h-3.5 text-teal-300" />
                      Video {story.code}
                    </span>
                    <span className="text-[0.65rem] font-semibold bg-white/15 px-2.5 py-1 rounded-full">
                      9:16 Reel
                    </span>
                  </div>

                  <div className="relative z-10 flex flex-col items-center text-center my-auto px-2">
                    <div className="w-20 h-20 rounded-full bg-white/15 backdrop-blur-md border border-white/40 flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(0,124,136,0.4)]">
                      <Play className="w-9 h-9 fill-white text-white translate-x-0.5" />
                    </div>
                    <h2 className="text-lg font-extrabold text-white mb-1.5">
                      Video {story.code} Ready
                    </h2>
                    <p className="text-xs text-teal-100/90 leading-relaxed">
                      Add the video URL for <span className="font-bold">{story.slug}</span> in{' '}
                      <code className="bg-black/40 px-1.5 py-0.5 rounded">VIDEO_STORIES</code> to stream here.
                    </p>
                  </div>

                  <div className="relative z-10 pt-4 border-t border-white/15 text-left">
                    <p className="text-[0.7rem] font-bold text-teal-300 uppercase tracking-wider">
                      {story.department}
                    </p>
                    <p className="text-xs font-semibold text-white/95 mt-0.5 line-clamp-2">
                      {story.title}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Story Details & Navigation */}
          <div className="md:col-span-6 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100">
            <div className="inline-flex items-center gap-2 bg-[#F5EEF4] text-[#680858] text-xs font-bold px-3.5 py-1.5 rounded-full mb-3">
              <span>Video {story.code}</span>
              <span>•</span>
              <span>{story.department}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#173C4B] leading-tight">
              {story.title}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#4A6568] leading-relaxed text-justify">
              {story.description}
            </p>

            <div className="mt-6 p-4 rounded-2xl bg-[#F9FBFC] border border-gray-100">
              <span className="block text-[0.7rem] font-bold uppercase tracking-wider text-[#6B8A8D] mb-1">
                Direct Video URL
              </span>
              <code className="text-xs sm:text-sm font-bold text-[#007C88] break-all">
                /testimonials/{story.slug}
              </code>
            </div>

            {/* Previous / Next Reel Controls */}
            <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-between gap-3">
              {prevStory ? (
                <Link
                  to={`/testimonials/${prevStory.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#173C4B] hover:text-[#007C88] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Video {prevStory.code}</span>
                </Link>
              ) : (
                <span />
              )}

              {nextStory ? (
                <Link
                  to={`/testimonials/${nextStory.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#007C88] hover:text-[#680858] transition-colors"
                >
                  <span>Next: Video {nextStory.code}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/testimonials"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#007C88] hover:text-[#680858] transition-colors"
                >
                  <span>All Reels</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
    </div>
  )
}
