import { useState } from 'react'
import { User, Mail, Save } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { supabase } from '../lib/supabase'

export default function ProfilePage() {
  const { user } = useAuthStore()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    if (!user) return
    setSaving(true)
    await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id)
    setSaving(false); setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!user) return null

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Профиль</h1>
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-bold text-2xl">
            {user.full_name?.[0] || user.email[0].toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-lg">{user.full_name || 'Студент'}</p>
            <p className="text-sm text-gray-500">{user.email}</p>
            <span className={`inline-block text-xs px-2 py-0.5 rounded-full mt-1 ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700'}`}>
              {user.role === 'admin' ? 'Əкімші' : 'Студент'}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Аты-жөні</label>
            <div className="relative">
              <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={fullName} onChange={e => setFullName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-300" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email (өзгертуге болмайды)</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={user.email} disabled
                className="w-full pl-10 pr-4 py-3 border border-gray-100 bg-gray-50 rounded-xl text-sm text-gray-400" />
            </div>
          </div>
          <button onClick={save} disabled={saving}
            className={`flex items-center justify-center gap-2 w-full py-3 text-white font-medium rounded-xl transition-colors ${saved ? 'bg-green-600' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
            <Save size={16} />
            {saving ? 'Сақталуда...' : saved ? 'Сақталды ✓' : 'Сақтау'}
          </button>
        </div>
      </div>
    </div>
  )
}
