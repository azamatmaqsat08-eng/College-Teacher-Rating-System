import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { Star, Send, Trash2, Edit2, MessageSquare, Users, Eye, EyeOff, Heart, Check, X } from 'lucide-react'
import { supabase, Teacher, Rating, Comment } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'
import { formatDistanceToNow } from 'date-fns'
import { kk } from 'date-fns/locale'

const CRITERIA = [
  { key: 'teaching_quality', label: 'Оқыту сапасы' },
  { key: 'availability', label: 'Қолжетімділік' },
  { key: 'knowledge', label: 'Білім деңгейі' },
  { key: 'fairness', label: 'Əділдік' },
] as const

export default function TeacherPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuthStore()
  const [teacher, setTeacher] = useState<Teacher | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [myRating, setMyRating] = useState<Rating | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [ratingForm, setRatingForm] = useState({ teaching_quality: 0, availability: 0, knowledge: 0, fairness: 0 })
  const [comment, setComment] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editingComment, setEditingComment] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const commentsEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!id) return
    fetchAll()
    const channel = supabase.channel(`comments-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments', filter: `teacher_id=eq.${id}` },
        () => fetchComments()
      ).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [id, user])

  const fetchAll = async () => {
    setLoading(true)
    const [t, c, r, f] = await Promise.all([
      supabase.from('teachers').select('*').eq('id', id!).single(),
      supabase.from('comments').select('*, profiles(full_name, avatar_url)').eq('teacher_id', id!).eq('is_approved', true).order('created_at', { ascending: false }),
      user ? supabase.from('ratings').select('*').eq('teacher_id', id!).eq('user_id', user.id).single() : Promise.resolve({ data: null }),
      user ? supabase.from('favorites').select('id').eq('teacher_id', id!).eq('user_id', user.id).single() : Promise.resolve({ data: null }),
    ])
    setTeacher(t.data)
    setComments(c.data || [])
    setMyRating(r.data)
    setIsFavorite(!!f.data)
    if (r.data) {
      setRatingForm({ teaching_quality: r.data.teaching_quality, availability: r.data.availability, knowledge: r.data.knowledge, fairness: r.data.fairness })
    }
    setLoading(false)
  }

  const fetchComments = async () => {
    const { data } = await supabase.from('comments').select('*, profiles(full_name, avatar_url)').eq('teacher_id', id!).eq('is_approved', true).order('created_at', { ascending: false })
    setComments(data || [])
  }

  const submitRating = async () => {
    if (!user || !id) return
    if (Object.values(ratingForm).some(v => v === 0)) { alert('Барлық критерийлерді бағалаңыз'); return }
    setSubmitting(true)
    if (myRating) {
      await supabase.from('ratings').update(ratingForm).eq('id', myRating.id)
    } else {
      await supabase.from('ratings').insert({ ...ratingForm, teacher_id: id, user_id: user.id })
    }
    await fetchAll()
    setSubmitting(false)
  }

  const submitComment = async () => {
    if (!user || !id || comment.trim().length < 10) return
    setSubmitting(true)
    await supabase.from('comments').insert({ teacher_id: id, user_id: user.id, content: comment.trim(), is_anonymous: isAnonymous })
    setComment('')
    setSubmitting(false)
    setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 300)
  }

  const deleteComment = async (commentId: string) => {
    if (!confirm('Пікірді жою керек пе?')) return
    await supabase.from('comments').delete().eq('id', commentId)
  }

  const saveEdit = async (commentId: string) => {
    if (editText.trim().length < 10) return
    await supabase.from('comments').update({ content: editText.trim(), updated_at: new Date().toISOString() }).eq('id', commentId)
    setEditingComment(null)
  }

  const toggleFavorite = async () => {
    if (!user) return
    if (isFavorite) {
      await supabase.from('favorites').delete().eq('user_id', user.id).eq('teacher_id', id!)
    } else {
      await supabase.from('favorites').insert({ user_id: user.id, teacher_id: id! })
    }
    setIsFavorite(!isFavorite)
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 rounded-full border-b-2 border-indigo-600" /></div>
  if (!teacher) return <div className="text-center py-20 text-gray-500">Оқытушы табылмады</div>

  const avg = (Object.values(ratingForm).reduce((a, b) => a + b, 0) / 4) || 0

  return (
    <div className="max-w-4xl mx-auto">
      {/* Teacher Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
        <div className="flex flex-col sm:flex-row gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0">
            {teacher.full_name.split(' ').map(n => n[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{teacher.full_name}</h1>
                <p className="text-indigo-600 font-medium">{teacher.subject}</p>
                <p className="text-gray-500 text-sm">{teacher.department} факультеті</p>
              </div>
              {user && (
                <button onClick={toggleFavorite} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border transition-colors text-sm font-medium ${isFavorite ? 'text-red-500 border-red-200 bg-red-50' : 'text-gray-500 border-gray-200 hover:border-red-200 hover:text-red-400'}`}>
                  <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
                  {isFavorite ? 'Таңдаулыда' : 'Таңдаулыға'}
                </button>
              )}
            </div>
            {teacher.bio && <p className="mt-3 text-sm text-gray-600 leading-relaxed">{teacher.bio}</p>}
          </div>
        </div>

        {/* Rating stats */}
        <div className="mt-5 pt-5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-indigo-700">{teacher.avg_rating.toFixed(1)}</div>
            <div className="flex justify-center mt-1">{[1,2,3,4,5].map(s => <Star key={s} size={12} className={s <= Math.round(teacher.avg_rating) ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-200'} />)}</div>
            <div className="text-xs text-gray-500 mt-1">Жалпы рейтинг</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-800">{teacher.total_ratings}</div>
            <div className="text-xs text-gray-500 mt-2">Студент бағалады</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-800">{comments.length}</div>
            <div className="text-xs text-gray-500 mt-2">Пікір</div>
          </div>
          <div className="text-center">
            <div className={`text-3xl font-bold ${teacher.avg_rating >= 4.5 ? 'text-green-600' : teacher.avg_rating >= 3.5 ? 'text-amber-500' : 'text-red-500'}`}>
              {teacher.avg_rating >= 4.5 ? 'Үздік' : teacher.avg_rating >= 3.5 ? 'Жақсы' : 'Орташа'}
            </div>
            <div className="text-xs text-gray-500 mt-2">Деңгей</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rating Form */}
        <div className="lg:col-span-1">
          {user ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 sticky top-24">
              <h2 className="font-semibold text-gray-900 mb-4">{myRating ? 'Бағаны өзгерту' : 'Баға беру'}</h2>
              <div className="space-y-4">
                {CRITERIA.map(c => (
                  <div key={c.key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{c.label}</span>
                      <span className="font-medium text-indigo-700">{ratingForm[c.key] || '—'}/5</span>
                    </div>
                    <div className="flex gap-1">
                      {[1,2,3,4,5].map(v => (
                        <button key={v} onClick={() => setRatingForm(prev => ({ ...prev, [c.key]: v }))}
                          className={`flex-1 h-8 rounded-md transition-colors ${ratingForm[c.key] >= v ? 'bg-indigo-600' : 'bg-gray-100 hover:bg-indigo-100'}`} />
                      ))}
                    </div>
                  </div>
                ))}
                {avg > 0 && (
                  <div className="pt-2 border-t border-gray-100 flex justify-between text-sm">
                    <span className="text-gray-500">Орташа:</span>
                    <span className="font-bold text-indigo-700">{avg.toFixed(2)}</span>
                  </div>
                )}
              </div>
              <button onClick={submitRating} disabled={submitting || Object.values(ratingForm).some(v => v === 0)}
                className="mt-4 w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors text-sm">
                {submitting ? 'Сақталуда...' : myRating ? 'Жаңарту' : 'Баға беру'}
              </button>
            </div>
          ) : (
            <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-5 text-center">
              <Star size={32} className="mx-auto text-indigo-300 mb-2" />
              <p className="text-sm text-gray-600 mb-3">Баға беру үшін жүйеге кіріңіз</p>
              <a href="/login" className="inline-block px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors">Кіру</a>
            </div>
          )}
        </div>

        {/* Comments */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare size={18} className="text-indigo-600" />
            Пікірлер ({comments.length})
            <span className="text-xs font-normal text-green-600 bg-green-50 px-2 py-0.5 rounded-full ml-1">● Тікелей жаңарту</span>
          </h2>

          {user && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Пікіріңізді жазыңыз (кемінде 10 символ)..."
                className="w-full text-sm border-0 outline-none resize-none h-24 text-gray-700 placeholder-gray-400" />
              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <button onClick={() => setIsAnonymous(!isAnonymous)}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors ${isAnonymous ? 'bg-gray-800 text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
                  {isAnonymous ? <EyeOff size={13} /> : <Eye size={13} />}
                  {isAnonymous ? 'Жасырын' : 'Ашық'}
                </button>
                <button onClick={submitComment} disabled={submitting || comment.trim().length < 10}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors">
                  <Send size={14} /> Жіберу
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3" ref={commentsEndRef}>
            {comments.map(c => (
              <div key={c.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-xs">
                      {c.is_anonymous ? '?' : (c.profiles?.full_name?.[0] || 'С')}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{c.is_anonymous ? 'Жасырын студент' : (c.profiles?.full_name || 'Студент')}</p>
                      <p className="text-xs text-gray-400">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true, locale: kk })}</p>
                    </div>
                  </div>
                  {user?.id === c.user_id && (
                    <div className="flex gap-1">
                      <button onClick={() => { setEditingComment(c.id); setEditText(c.content) }} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"><Edit2 size={14} /></button>
                      <button onClick={() => deleteComment(c.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"><Trash2 size={14} /></button>
                    </div>
                  )}
                </div>
                {editingComment === c.id ? (
                  <div>
                    <textarea value={editText} onChange={e => setEditText(e.target.value)} className="w-full text-sm border border-gray-200 rounded-lg p-2 outline-none focus:ring-2 focus:ring-indigo-300 resize-none h-20" />
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => saveEdit(c.id)} className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white text-xs rounded-lg"><Check size={12} /> Сақтау</button>
                      <button onClick={() => setEditingComment(null)} className="flex items-center gap-1 px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-lg"><X size={12} /> Болдырмау</button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700 leading-relaxed">{c.content}</p>
                )}
              </div>
            ))}
            {comments.length === 0 && (
              <div className="text-center py-10 text-gray-400">
                <MessageSquare size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Пікір жоқ. Бірінші болып жазыңыз!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
