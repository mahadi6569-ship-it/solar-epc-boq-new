import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars. Check .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export type Role = 'super_admin' | 'admin' | 'user'

export interface Profile {
  id: string
  full_name: string
  username: string
  role: Role
  avatar_color: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CompanySettings {
  id: string
  company_name: string
  company_email: string | null
  email_verified: boolean
  currency: string
  currency_symbol: string
  google_drive_link: string | null
  backup_time: string
  backup_email_notify: boolean
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  name: string
  client_name: string | null
  location: string | null
  capacity_kwp: number | null
  status: 'active' | 'completed' | 'on_hold' | 'cancelled'
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface BoqRecord {
  id: string
  project_id: string
  sl_no: number | null
  category: string | null
  description: string
  unit: string | null
  quantity: number
  unit_price: number
  total_price: number
  brand: string | null
  origin: string | null
  remarks: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: string
  name: string
  category: string | null
  unit: string | null
  default_price: number
  brand: string | null
  origin: string | null
  is_active: boolean
  created_at: string
}

export interface ProductMapping {
  id: string
  product_id: string
  mapping_key: string
  mapping_value: string | null
  is_active: boolean
  created_at: string
}

export interface SystemRule {
  id: string
  rule_name: string
  rule_type: 'pricing' | 'rolling' | 'discount' | 'tax' | 'custom'
  rule_value: Record<string, unknown>
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface TeamChatMessage {
  id: string
  sender_id: string
  content: string
  mentioned_users: string[]
  reply_to_id: string | null
  created_at: string
  sender?: Profile
}

export interface ChatNotification {
  id: string
  recipient_id: string
  sender_id: string
  message_id: string
  type: 'mention' | 'reply'
  is_read: boolean
  created_at: string
  sender?: Profile
  message?: TeamChatMessage
}

export interface AiChatMessage {
  id: string
  user_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface ApprovalRequest {
  id: string
  requester_id: string
  reviewer_id: string | null
  action_type: 'add' | 'update' | 'delete'
  target_table: string
  target_id: string | null
  payload: Record<string, unknown>
  status: 'pending' | 'approved' | 'rejected'
  rejection_reason: string | null
  created_at: string
  reviewed_at: string | null
  requester?: Profile
  reviewer?: Profile
}

export interface BackupLog {
  id: string
  status: 'success' | 'failed' | 'running'
  file_name: string | null
  drive_link: string | null
  file_size_kb: number | null
  error_message: string | null
  triggered_by: string | null
  created_at: string
}
