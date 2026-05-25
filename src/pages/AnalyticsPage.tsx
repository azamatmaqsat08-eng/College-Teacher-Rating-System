import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar, PieChart, Pie, Cell, Legend } from 'recharts'
import { supabase, Teacher } from '../lib/supabase'
import { BarChart2, TrendingUp, Award, Users } from 'lucide-react'

const COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444', '#14B8A6']

export default function AnalyticsPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('teachers').select('*').eq('is_active', true).order('avg_rating', { ascending: false })
      .then(({ data }) => { setTeachers(data || []); setLoading(false) })
  }, [])

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin h-8 w-8 rounded-full border-b-2 border-indigo-600"/></div>

  // Department averages
  const deptMap: Record<string, { total: number; count: number }> = {}
  teachers.forEach(t => {
    if (!deptMap[t.department]) deptMap[t.department] = { total: 0, count: 0 }
    deptMap[t.department].total += t.avg_rating
    deptMap[t.department].count++
  })
  const deptData = Object.entries(deptMap).map(([name, { total, count }]) => ({
    name, avg: parseFloat((total / count).toFixed(2)), count
  })).sort((a, b) => b.avg - a.avg)

  // Top teachers for radar
  const top5 = teachers.slice(0, 5)
  const radarData = [
    { subject: 'Рейтинг', ...Object.fromEntries(top5.map(t => [t.full_name.split(' ')[0], t.avg_rating * 20])) },
    { subject: 'Белсенділік', ...Object.fromEntries(top5.map(t => [t.full_name.split(' ')[0], Math.min(t.total_ratings / 80 * 100, 100)])) },
  ]

  // Rating distribution
  const distData = [
    { label: '4.5–5.0', count: teachers.filter(t => t.avg_rating >= 4.5).length, color: '#10B981' },
    { label: '4.0–4.5', count: teachers.filter(t => t.avg_rating >= 4.0 && t.avg_rating < 4.5).length, color: '#6366F1' },
    { label: '3.5–4.0', count: teachers.filter(t => t.avg_rating >= 3.5 && t.avg_rating < 4.0).length, color: '#F59E0B' },
    { label: '< 3.5', count: teachers.filter(t => t.avg_rating < 3.5).length, color: '#EF4444' },
  ]

  const totalRatings = teachers.reduce((s, t) => s + t.total_ratings, 0)
  const avgRating = teachers.reduce((s, t) => s + t.avg_rating, 0) / teachers.length

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2"><BarChart2 size={24} className="text-indigo-600"/>Аналитика</h1>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KPICard icon={<Users size={20}/>} label="Барлық оқытушы" value={teachers.length} color="bg-indigo-100 text-indigo-700" />
        <KPICard icon={<Award size={20}/>} label="Орташа рейтинг" value={avgRating.toFixed(2)} color="bg-amber-100 text-amber-700" />
        <KPICard icon={<TrendingUp size={20}/>} label="Жалпы баға" value={totalRatings} color="bg-green-100 text-green-700" />
        <KPICard icon={<BarChart2 size={20}/>} label="Факультет саны" value={Object.keys(deptMap).length} color="bg-purple-100 text-purple-700" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Department bar chart */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Факультет бойынша орташа рейтинг</h2>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={deptData} margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-15} textAnchor="end" height={50} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => v.toFixed(2)} />
              <Bar dataKey="avg" fill="#6366F1" radius={[4, 4, 0, 0]} name="Орташа рейтинг" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Rating distribution pie */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Рейтинг бөлінісі</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={distData} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={100} label={({label, count}) => `${label}: ${count}`}>
                {distData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top teachers table */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Үздік 10 оқытушы</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 text-gray-500 font-medium">#</th>
                <th className="text-left py-2 text-gray-500 font-medium">Аты-жөні</th>
                <th className="text-left py-2 text-gray-500 font-medium">Факультет</th>
                <th className="text-left py-2 text-gray-500 font-medium">Пән</th>
                <th className="text-right py-2 text-gray-500 font-medium">Рейтинг</th>
                <th className="text-right py-2 text-gray-500 font-medium">Бағалар</th>
              </tr>
            </thead>
            <tbody>
              {teachers.slice(0, 10).map((t, i) => (
                <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 text-gray-400">{i + 1}</td>
                  <td className="py-3 font-medium text-gray-900">{t.full_name}</td>
                  <td className="py-3 text-gray-600">{t.department}</td>
                  <td className="py-3 text-gray-500">{t.subject}</td>
                  <td className="py-3 text-right">
                    <span className={`font-bold ${t.avg_rating >= 4.5 ? 'text-green-600' : t.avg_rating >= 3.5 ? 'text-amber-600' : 'text-red-500'}`}>
                      ★ {t.avg_rating.toFixed(1)}
                    </span>
                  </td>
                  <td className="py-3 text-right text-gray-500">{t.total_ratings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function KPICard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className={`inline-flex p-2 rounded-lg ${color} mb-3`}>{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-500 mt-0.5">{label}</div>
    </div>
  )
}
