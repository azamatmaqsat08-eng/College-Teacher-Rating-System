import { Outlet, Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { GraduationCap, Search, Heart, BarChart2, Shield, Bell, User, LogOut, Menu, X } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { supabase, Notification } from '../../lib/supabase'

export default function Layout() {
  const { user, signOut } = useAuthStore()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifs, setShowNotifs] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    if (!user) return
    supabase.from('notifications').select('*').eq('user_id', user.id).eq('is_read', false).order('created_at', { ascending: false }).limit(10)
      .then(({ data }) => setNotifications(data || []))

    const channel = supabase.channel('notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        payload => setNotifications(prev => [payload.new as Notification, ...prev])
      ).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [user])

  const markRead = async () => {
    if (!user || notifications.length === 0) return
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false)
    setNotifications([])
    setShowNotifs(false)
  }

  const handleSignOut = async () => { await signOut(); navigate('/login') }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 font-bold text-indigo-700 text-lg">
                <GraduationCap size={24} />
                <span className="hidden sm:inline">RateMyTeacher KZ</span>
              </Link>
              <div className="hidden md:flex items-center gap-1">
                <NavLink to="/" icon={<Search size={16}/>} label="Іздеу" />
                {user && <NavLink to="/favorites" icon={<Heart size={16}/>} label="Таңдаулылар" />}
                {user && <NavLink to="/analytics" icon={<BarChart2 size={16}/>} label="Аналитика" />}
                {user?.role === 'admin' && <NavLink to="/admin" icon={<Shield size={16}/>} label="Админ" />}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <div className="relative">
                    <button onClick={() => setShowNotifs(!showNotifs)} className="relative p-2 rounded-full hover:bg-gray-100 text-gray-600">
                      <Bell size={20} />
                      {notifications.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">{notifications.length}</span>
                      )}
                    </button>
                    {showNotifs && (
                      <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b">
                          <span className="font-semibold text-sm">Хабарламалар</span>
                          <button onClick={markRead} className="text-xs text-indigo-600 hover:underline">Барлығын оқылды</button>
                        </div>
                        <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                          {notifications.length === 0 ? (
                            <p className="text-sm text-gray-400 text-center py-6">Жаңа хабарлама жоқ</p>
                          ) : notifications.map(n => (
                            <div key={n.id} className="px-4 py-3 hover:bg-gray-50">
                              <p className="text-sm font-medium text-gray-800">{n.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <Link to="/profile" className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-100 text-sm text-gray-700">
                    <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold text-xs">
                      {user.full_name?.[0] || user.email[0].toUpperCase()}
                    </div>
                    <span className="hidden sm:inline max-w-24 truncate">{user.full_name || user.email}</span>
                  </Link>
                  <button onClick={handleSignOut} className="p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-red-500 transition-colors">
                    <LogOut size={18} />
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">Кіру</Link>
                  <Link to="/register" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors">Тіркелу</Link>
                </div>
              )}
              <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 rounded-lg hover:bg-gray-100">
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-100 px-4 py-3 space-y-1 bg-white">
            <MobileNavLink to="/" icon={<Search size={16}/>} label="Іздеу" onClick={() => setMobileMenuOpen(false)} />
            {user && <MobileNavLink to="/favorites" icon={<Heart size={16}/>} label="Таңдаулылар" onClick={() => setMobileMenuOpen(false)} />}
            {user && <MobileNavLink to="/analytics" icon={<BarChart2 size={16}/>} label="Аналитика" onClick={() => setMobileMenuOpen(false)} />}
            {user?.role === 'admin' && <MobileNavLink to="/admin" icon={<Shield size={16}/>} label="Админ панель" onClick={() => setMobileMenuOpen(false)} />}
          </div>
        )}
      </nav>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}

function NavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-gray-600 hover:text-indigo-700 hover:bg-indigo-50 transition-colors font-medium">
      {icon}{label}
    </Link>
  )
}

function MobileNavLink({ to, icon, label, onClick }: { to: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link to={to} onClick={onClick} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-700">
      {icon}{label}
    </Link>
  )
}
