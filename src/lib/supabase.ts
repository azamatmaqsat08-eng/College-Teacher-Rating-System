import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Check .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export interface Profile {
  id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  role: 'student' | 'admin'
  created_at: string
}

export interface Teacher {
  id: string
  full_name: string
  department: string
  subject: string
  bio: string | null
  avatar_url: string | null
  email: string | null
  avg_rating: number
  total_ratings: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Rating {
  id: string
  teacher_id: string
  user_id: string
  teaching_quality: number
  availability: number
  knowledge: number
  fairness: number
  overall: number
  created_at: string
}

export interface Comment {
  id: string
  teacher_id: string
  user_id: string
  content: string
  is_anonymous: boolean
  is_approved: boolean
  created_at: string
  updated_at: string
  profiles?: { full_name: string | null; avatar_url: string | null }
}

export interface Favorite {
  id: string
  user_id: string
  teacher_id: string
  created_at: string
  teachers?: Teacher
}

export interface Notification {
  id: string
  user_id: string
  type: 'new_comment' | 'rating_update' | 'system'
  title: string
  message: string
  is_read: boolean
  metadata: Record<string, unknown> | null
  created_at: string
}
