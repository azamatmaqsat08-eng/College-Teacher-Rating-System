import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, Eye, EyeOff, Users, MessageSquare, Star, Shield } from 'lucide-react'
import { supabase, Teacher, Comment, Profile } from '../lib/supabase'

type Tab = 'teachers' | 'comments' | 'users'

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>('teachers')
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [comments, setComments] = useState<(Comment & { teachers?: { full_name: string } })[]>([])
  const [users, setUsers] = useState<Profile[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Teacher | null>(null)
  const [form, setForm] = useState({ full_name: '', department: '', subject: '', bio: '', email: '' })
  const [loading, setLoading] = useState(false)

  useEffect(() => { fetchAll() }, [tab])

  const fetchAll = async () => {
    if (tab === 'teachers') {
      const { data } = await supabase.from('teachers').select('*').order('full_name')
      setTeachers(data || [])
    } else if (tab === 'comments') {
      const { data } = await supabase.from('comments').select('*, teachers(full_name), profiles(full_name)').order('created_at', { ascending: false })
      setComments(data || [])
    } else {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false })
      setUsers(data || [])
    }
  }

  const handleSave = async () => {
    if (!form.full_name || !form.department || !form.subject) return
    setLoading(true)
    if (editing) {
      await supabase.from('teachers').update({ ...form, updated_at: new Date().toISOString() }).eq('id', editing.id)
    } else {
      await supabase.from('teachers').insert(form)
    }
    setShowForm(false); setEditing(null); setForm({ full_name: '', department: '', subject: '', bio: '', email: '' })
    fetchAll(); setLoading(false)
  }

  const deleteTeacher = async (id: string) => {
    if (!confirm('Оқытушыны жою керек пе?')) return
    await supabase.from('teachers').update({ is_active: false }).eq('id', id)
    fetchAll()
  }

  const toggleTeacherActive = async (t: Teacher) => {
    await supabase.from('teachers').update({ is_active: !t.is_active }).eq('id', t.id)
    fetchAll()
  }

  const toggleCommentApproval = async (c: Comment) => {
    await supabase.from('comments').update({ is_approved: !c.is_approved }).eq('id', c.id)
    fetchAll()
  }

  const makeAdmin = async (userId: string, current: string) => {
    const newRole = current === 'admin' ? 'student' : 'admin'
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    fetchAll()
  }

  const openEdit = (t: Teacher) => {
    setEditing(t); setShowForm(true)
    setForm({ full_name: t.full_name, department: t.department, subject: t.subject, bio: t.bio || '', email: t.email || '' })
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-100 rounded-xl"><Shield size={20} className="text-indigo-700" /></div>
        <h1 className="text-2xl font-bold text-gray-900">Админ панель</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {([['teachers', 'Оқытушылар', <Star size={14}/>], ['comments', 'Пікірлер', <MessageSquare size={14}/>], ['users', 'Пайдаланушылар', <Users size={14}/>]] as const).map(([key, label, icon]) => (
          <button key={key} onClick={() => setTab(key as Tab)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === key ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
            {icon}{label}
          </button>
        ))}
      </div>

      {/* Teachers Tab */}
      {tab === 'teachers' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={() => { setShowForm(true); setEditing(null); setForm({ full_name: '', department: '', subject: '', bio: '', email: '' }) }}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors">
              <Plus size={16} /> Оқытушы қосу
            </button>
          </div>

          {showForm && (
            <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
              <h3 className="font-semibold text-gray-900 mb-4">{editing ? 'Өзгерту' : 'Жаңа оқытушы'}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  ['full_name', 'Аты-жөні *', 'text'],
                  ['department', 'Факультет *', 'text'],
                  ['subject', 'Пəн *', 'text'],
                  ['email', 'Email', 'email'],
                ].map(([key, label, type]) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                    <input type={type} value={(form as any)[key]} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-300" />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Биография</label>
                  <textarea value={form.bio} onChange={e => setForm(prev => ({ ...prev, bio: e.target.value }))} rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-300 resize-none" />
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={handleSave} disabled={loading}
                  className="px-5 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors">
                  {loading ? 'Сақталуда...' : 'Сақтау'}
                </button>
                <button onClick={() => { setShowForm(false); setEditing(null) }}
                  className="px-5 py-2 border border-gray-200 text-gray-600 text-sm rounded-lg hover:bg-gray-50 transition-colors">
                  Болдырмау
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Аты-жөні', 'Факультет', 'Пəн', 'Рейтинг', 'Күй', 'Əрекеттер'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-gray-500 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {teachers.map(t => (
                  <tr key={t.id} className={`hover:bg-gray-50 ${!t.is_active ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3 font-medium text-gray-900">{t.full_name}</td>
                    <td className="px-4 py-3 text-gray-600">{t.department}</td>
                    <td className="px-4 py-3 text-gray-500">{t.subject}</td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-indigo-700">★ {t.avg_rating.toFixed(1)}</span>
                      <span className="text-gray-400 text-xs ml-1">({t.total_ratings})</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {t.is_active ? 'Белсенді' : 'Өшірілген'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(t)} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded hover:bg-indigo-50"><Edit2 size={14}/></button>
                        <button onClick={() => toggleTeacherActive(t)} className="p-1.5 text-gray-400 hover:text-amber-600 rounded hover:bg-amber-50">
                          {t.is_active ? <EyeOff size={14}/> : <Eye size={14}/>}
                        </button>
                        <button onClick={() => deleteTeacher(t.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50"><Trash2 size={14}/></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Comments Tab */}
      {tab === 'comments' && (
        <div className="space-y-3">
          {comments.map(c => (
            <div key={c.id} className={`bg-white rounded-xl border p-4 ${c.is_approved ? 'border-gray-200' : 'border-amber-200 bg-amber-50'}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-indigo-600">{(c as any).teachers?.full_name}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs text-gray-500">{c.is_anonymous ? 'Жасырын' : (c as any).profiles?.full_name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${c.is_approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.is_approved ? 'Мақұлданған' : 'Күтуде'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">{c.content}</p>
                </div>
                <div className="flex gap-1 ml-3">
                  <button onClick={() => toggleCommentApproval(c)} className={`p-1.5 rounded ${c.is_approved ? 'text-amber-500 hover:bg-amber-50' : 'text-green-500 hover:bg-green-50'}`}>
                    {c.is_approved ? <EyeOff size={14}/> : <Eye size={14}/>}
                  </button>
                  <button onClick={async () => { await supabase.from('comments').delete().eq('id', c.id); fetchAll() }}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded"><Trash2 size={14}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Аты-жөні', 'Email', 'Рөл', 'Тіркелген', 'Əрекет'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-gray-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.full_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                      {u.role === 'admin' ? 'Əкімші' : 'Студент'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(u.created_at).toLocaleDateString('kk-KZ')}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => makeAdmin(u.id, u.role)}
                      className={`text-xs px-3 py-1 rounded-lg border transition-colors ${u.role === 'admin' ? 'border-gray-200 text-gray-500 hover:bg-gray-50' : 'border-purple-200 text-purple-600 hover:bg-purple-50'}`}>
                      {u.role === 'admin' ? 'Студент ету' : 'Əкімші ету'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
