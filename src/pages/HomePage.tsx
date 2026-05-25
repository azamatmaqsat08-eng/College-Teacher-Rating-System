import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Star, Users, Heart, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { supabase, Teacher } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

const DEPARTMENTS = ['Барлығы', 'Информатика', 'Математика', 'Физика', 'Экономика', 'Тілдер', 'Химия', 'История']

export default function HomePage() {
  const { user } = useAuthStore()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('Барлығы')
  const [sortBy, setSortBy] = useState<'avg_rating' | 'total_ratings' | 'full_name'>('avg_rating')
  const [favorites, setFavorites] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchTeachers()
    if (user) fetchFavorites()
  }, [dept, sortBy, user])

  const fetchTeachers = async () => {
    setLoading(true)
    let q = supabase.from('teachers').select('*').eq('is_active', true).order(sortBy, { ascending: sortBy === 'full_name' })
    if (dept !== 'Барлығы') q = q.eq('department', dept)
    const { data } = await q
    setTeachers(data || [])
    setLoading(false)
  }

  const fetchFavorites = async () => {
    const { data } = await supabase.from('favorites').select('teacher_id').eq('user_id', user!.id)
    setFavorites(new Set(data?.map(f => f.teacher_id) || []))
  }

  const toggleFavorite = async (teacherId: string, e: React.MouseEvent) => {
    e.preventDefault()
    if (!user) return
    if (favorites.has(teacherId)) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('teacher_id', teacherId)
      setFavorites(prev => { const s = new Set(prev); s.delete(teacherId); return s })
    } else {
      await supabase.from('favorites').insert({ user_id: user.id, teacher_id: teacherId })
      setFavorites(prev => new Set([...prev, teacherId]))
    }
  }

  const filtered = teachers.filter(t =>
    t.full_name.toLowerCase().includes(search.toLowerCase()) ||
    t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.department.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-2xl p-8 mb-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Оқытушыларды бағалаңыз</h1>
        <p className="text-indigo-200 mb-6">Студенттердің пікірлері негізінде ең үздік оқытушыларды табыңыз</p>
        <div className="relative max-w-2xl">
          <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Оқытушы аты, пән немесе факультет бойынша іздеу..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl text-gray-900 text-sm outline-none focus:ring-2 focus:ring-white/50"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6 items-center">
        <div className="flex gap-2 flex-wrap">
          {DEPARTMENTS.map(d => (
            <button key={d} onClick={() => setDept(d)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${dept === d ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-indigo-300'}`}>
              {d}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-gray-400" />
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-700 outline-none focus:ring-2 focus:ring-indigo-300">
            <option value="avg_rating">Рейтинг бойынша</option>
            <option value="total_ratings">Бағалар саны бойынша</option>
            <option value="full_name">Аты бойынша</option>
          </select>
        </div>
      </div>

      {/* Stats bar */}
      <div className="flex gap-4 mb-6 text-sm text-gray-500">
        <span className="font-medium text-gray-700">{filtered.length} оқытушы табылды</span>
        {search && <span>«{search}» бойынша</span>}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(teacher => (
            <Link key={teacher.id} to={`/teacher/${teacher.id}`}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                  {teacher.full_name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                </div>
                {user && (
                  <button onClick={e => toggleFavorite(teacher.id, e)}
                    className={`p-1.5 rounded-full transition-colors ${favorites.has(teacher.id) ? 'text-red-500' : 'text-gray-300 hover:text-red-400'}`}>
                    <Heart size={18} fill={favorites.has(teacher.id) ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>
              <h3 className="font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors leading-tight">{teacher.full_name}</h3>
              <p className="text-xs text-indigo-600 font-medium mt-0.5">{teacher.subject}</p>
              <p className="text-xs text-gray-500 mt-0.5">{teacher.department}</p>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <div className="flex items-center gap-1">
                  <Star size={14} className="text-amber-400 fill-amber-400" />
                  <span className="font-bold text-gray-900 text-sm">{teacher.avg_rating.toFixed(1)}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Users size={12} />
                  <span>{teacher.total_ratings} баға</span>
                </div>
              </div>
              <RatingBar value={teacher.avg_rating} />
            </Link>
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <Search size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="font-medium">Оқытушы табылмады</p>
          <p className="text-sm">Басқа кілт сөздер қолданып көріңіз</p>
        </div>
      )}
    </div>
  )
}

function RatingBar({ value }: { value: number }) {
  const pct = (value / 5) * 100
  const color = value >= 4.5 ? 'bg-green-500' : value >= 3.5 ? 'bg-amber-400' : 'bg-red-400'
  return (
    <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
      <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
      <div className="w-12 h-12 rounded-full bg-gray-200 mb-3" />
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
      <div className="h-3 bg-gray-100 rounded w-1/2 mb-1" />
      <div className="h-3 bg-gray-100 rounded w-2/3" />
      <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between">
        <div className="h-4 bg-gray-200 rounded w-12" />
        <div className="h-4 bg-gray-100 rounded w-16" />
      </div>
    </div>
  )
}
