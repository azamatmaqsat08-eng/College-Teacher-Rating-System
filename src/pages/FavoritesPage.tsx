import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Star, Users } from 'lucide-react'
import { supabase, Teacher } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

export default function FavoritesPage() {
  const { user } = useAuthStore()
  const [favorites, setFavorites] = useState<(Teacher & { fav_id: string })[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    supabase.from('favorites').select('id, teachers(*)').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => {
        setFavorites(data?.map(f => ({ ...(f.teachers as any), fav_id: f.id })) || [])
        setLoading(false)
      })
  }, [user])

  const remove = async (favId: string) => {
    await supabase.from('favorites').delete().eq('id', favId)
    setFavorites(prev => prev.filter(f => f.fav_id !== favId))
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 rounded-full border-b-2 border-indigo-600"/></div>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Heart size={24} className="text-red-500 fill-red-500" /> Таңдаулы оқытушылар
      </h1>
      {favorites.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <Heart size={48} className="mx-auto mb-3 opacity-20" />
          <p className="font-medium text-gray-500">Таңдаулы оқытушылар жоқ</p>
          <p className="text-sm mt-1">Оқытушы бетінде ❤️ белгісін басыңыз</p>
          <Link to="/" className="inline-block mt-4 px-5 py-2 bg-indigo-600 text-white text-sm rounded-xl hover:bg-indigo-700 transition-colors">Оқытушыларды қарау</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favorites.map(t => (
            <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:border-indigo-200 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                  {t.full_name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                </div>
                <button onClick={() => remove(t.fav_id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full">
                  <Heart size={18} fill="currentColor" />
                </button>
              </div>
              <Link to={`/teacher/${t.id}`}>
                <h3 className="font-semibold text-gray-900 hover:text-indigo-700 transition-colors">{t.full_name}</h3>
              </Link>
              <p className="text-xs text-indigo-600 font-medium mt-0.5">{t.subject}</p>
              <p className="text-xs text-gray-500">{t.department}</p>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <div className="flex items-center gap-1">
                  <Star size={14} className="text-amber-400 fill-amber-400" />
                  <span className="font-bold text-gray-900 text-sm">{t.avg_rating.toFixed(1)}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Users size={12} /><span>{t.total_ratings} баға</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
