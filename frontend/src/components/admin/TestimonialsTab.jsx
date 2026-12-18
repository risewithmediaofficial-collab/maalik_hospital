import { useState } from 'react'
import { Plus, Trash2, Film, CheckCircle2, AlertCircle } from 'lucide-react'
import { Card } from '../ui/index'
import {
  createAdminTestimonial,
  updateAdminTestimonial,
  deleteAdminTestimonial,
} from '../../services/bookingApi'
import { DEPARTMENTS } from '../../data/constants'

const CATEGORIES = [
  'Orthopaedics',
  'Obstetrics & Gynaecology',
  'VAARIS Fertility & IVF',
  'General Surgery',
  ...DEPARTMENTS.map((d) => d.name).filter(
    (n) =>
      !['Orthopaedics', 'Obstetrics & Gynaecology', 'General Surgery'].includes(n)
  ),
]

export default function TestimonialsTab({ testimonials = [], onRefresh }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [videoUrl, setVideoUrl] = useState('')
  const [duration, setDuration] = useState('1:00')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setCreating(true)
    setMsg({ type: '', text: '' })
    try {
      await createAdminTestimonial({
        title: title.trim(),
        category,
        videoUrl: videoUrl.trim(),
        duration: duration.trim() || '1:00',
        description: description.trim(),
      })
      setTitle('')
      setVideoUrl('')
      setDescription('')
      setMsg({ type: 'success', text: 'Testimonial reel added.' })
      onRefresh?.()
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to add testimonial.' })
    } finally {
      setCreating(false)
    }
  }

  const handleToggleActive = async (item) => {
    try {
      await updateAdminTestimonial(item.id, { active: !item.active })
      onRefresh?.()
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to update testimonial.' })
    }
  }

  const handleDelete = async (item) => {
    try {
      await deleteAdminTestimonial(item.id)
      onRefresh?.()
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Failed to delete testimonial.' })
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Film className="w-4 h-4 text-[#680858]" />
          <h2 className="text-lg font-extrabold text-[#173C4B]">
            Add Patient Video Testimonial
          </h2>
        </div>

        {msg.text && (
          <div
            className={`mb-3 p-3 rounded-xl border text-xs flex items-center gap-2 ${
              msg.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-[#EDF8F2] border-emerald-200 text-[#336e52]'
            }`}
          >
            {msg.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{msg.text}</span>
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Reel Title (e.g. Knee Replacement Recovery)"
              required
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B] bg-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="Video URL (.mp4 or YouTube embed URL)"
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
            />
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Duration (e.g. 1:15)"
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short patient story description..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#173C4B]"
          />
          <button
            type="submit"
            disabled={creating}
            className="btn-purple px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Adding...' : 'Add Video Reel'}</span>
          </button>
        </form>
      </Card>

      <div className="space-y-3">
        {testimonials.map((item) => (
          <Card
            key={item.id}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[0.65rem] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E6F5F6] text-[#007C88]">
                  {item.category}
                </span>
                <span className="text-[0.65rem] font-bold text-[#6B8A8D]">
                  /testimonials/{item.slug} · {item.duration}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-[#173C4B] truncate">
                {item.title}
              </h3>
              <p className="text-xs text-[#4A6568] line-clamp-2">
                {item.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleToggleActive(item)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  item.active
                    ? 'bg-[#EDF8F2] text-[#336e52] border-emerald-200'
                    : 'bg-gray-100 text-gray-500 border-gray-200'
                }`}
              >
                {item.active ? 'Published' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => handleDelete(item)}
                className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                title="Delete testimonial"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
