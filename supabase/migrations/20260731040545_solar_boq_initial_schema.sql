
/*
# Solar EPC BOQ Team Web - Complete Schema

## Tables Created:
1. profiles - User profiles with roles (super_admin, admin, user)
2. company_settings - Company name, email, currency, drive backup config
3. projects - Solar EPC projects
4. boq_records - Bill of Quantities line items
5. products - Product/material master list
6. product_mappings - Product to category mappings
7. system_rules - Pricing/rolling rules
8. team_chat_messages - Team chat with 7-day rolling deletion
9. chat_notifications - @mention notifications
10. ai_chat_history - AI chat with 2-day rolling history
11. approval_requests - Pending changes awaiting admin approval
12. backup_logs - Backup execution history
13. email_verifications - OTP verification for company email

## Security:
- RLS enabled on all tables
- Role-based access enforced at DB level
- Authenticated-only access
*/

-- PROFILES TABLE
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  username text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('super_admin', 'admin', 'user')),
  avatar_color text DEFAULT '#3B82F6',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert" ON profiles;
CREATE POLICY "profiles_insert" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')))
  WITH CHECK (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "profiles_delete" ON profiles;
CREATE POLICY "profiles_delete" ON profiles FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

-- COMPANY SETTINGS
CREATE TABLE IF NOT EXISTS company_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL DEFAULT 'Solar EPC Company',
  company_email text,
  email_verified boolean DEFAULT false,
  currency text DEFAULT 'BDT',
  currency_symbol text DEFAULT '৳',
  google_drive_link text,
  backup_time text DEFAULT '02:00',
  backup_email_notify boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE company_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "company_settings_select" ON company_settings;
CREATE POLICY "company_settings_select" ON company_settings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "company_settings_insert" ON company_settings;
CREATE POLICY "company_settings_insert" ON company_settings FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "company_settings_update" ON company_settings;
CREATE POLICY "company_settings_update" ON company_settings FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "company_settings_delete" ON company_settings;
CREATE POLICY "company_settings_delete" ON company_settings FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

-- EMAIL VERIFICATIONS (OTP)
CREATE TABLE IF NOT EXISTS email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  otp_code text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes'),
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "email_verif_select" ON email_verifications;
CREATE POLICY "email_verif_select" ON email_verifications FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "email_verif_insert" ON email_verifications;
CREATE POLICY "email_verif_insert" ON email_verifications FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "email_verif_update" ON email_verifications;
CREATE POLICY "email_verif_update" ON email_verifications FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "email_verif_delete" ON email_verifications;
CREATE POLICY "email_verif_delete" ON email_verifications FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

-- PROJECTS
CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  client_name text,
  location text,
  capacity_kwp numeric,
  status text DEFAULT 'active' CHECK (status IN ('active','completed','on_hold','cancelled')),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projects_select" ON projects;
CREATE POLICY "projects_select" ON projects FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "projects_insert" ON projects;
CREATE POLICY "projects_insert" ON projects FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "projects_update" ON projects;
CREATE POLICY "projects_update" ON projects FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "projects_delete" ON projects;
CREATE POLICY "projects_delete" ON projects FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

-- BOQ RECORDS
CREATE TABLE IF NOT EXISTS boq_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  sl_no integer,
  category text,
  description text NOT NULL,
  unit text,
  quantity numeric DEFAULT 0,
  unit_price numeric DEFAULT 0,
  total_price numeric GENERATED ALWAYS AS (quantity * unit_price) STORED,
  brand text,
  origin text,
  remarks text,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE boq_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "boq_select" ON boq_records;
CREATE POLICY "boq_select" ON boq_records FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "boq_insert" ON boq_records;
CREATE POLICY "boq_insert" ON boq_records FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "boq_update" ON boq_records;
CREATE POLICY "boq_update" ON boq_records FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "boq_delete" ON boq_records;
CREATE POLICY "boq_delete" ON boq_records FOR DELETE TO authenticated USING (true);

-- PRODUCTS
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text,
  unit text,
  default_price numeric DEFAULT 0,
  brand text,
  origin text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "products_select" ON products;
CREATE POLICY "products_select" ON products FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "products_insert" ON products;
CREATE POLICY "products_insert" ON products FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "products_update" ON products;
CREATE POLICY "products_update" ON products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "products_delete" ON products;
CREATE POLICY "products_delete" ON products FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

-- PRODUCT MAPPINGS
CREATE TABLE IF NOT EXISTS product_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  mapping_key text NOT NULL,
  mapping_value text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE product_mappings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mappings_select" ON product_mappings;
CREATE POLICY "mappings_select" ON product_mappings FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "mappings_insert" ON product_mappings;
CREATE POLICY "mappings_insert" ON product_mappings FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "mappings_update" ON product_mappings;
CREATE POLICY "mappings_update" ON product_mappings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "mappings_delete" ON product_mappings;
CREATE POLICY "mappings_delete" ON product_mappings FOR DELETE TO authenticated USING (true);

-- SYSTEM RULES
CREATE TABLE IF NOT EXISTS system_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_name text NOT NULL,
  rule_type text NOT NULL CHECK (rule_type IN ('pricing','rolling','discount','tax','custom')),
  rule_value jsonb NOT NULL DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE system_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rules_select" ON system_rules;
CREATE POLICY "rules_select" ON system_rules FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "rules_insert" ON system_rules;
CREATE POLICY "rules_insert" ON system_rules FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "rules_update" ON system_rules;
CREATE POLICY "rules_update" ON system_rules FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "rules_delete" ON system_rules;
CREATE POLICY "rules_delete" ON system_rules FOR DELETE TO authenticated USING (true);

-- TEAM CHAT MESSAGES (7-day rolling)
CREATE TABLE IF NOT EXISTS team_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  mentioned_users uuid[] DEFAULT '{}',
  reply_to_id uuid REFERENCES team_chat_messages(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE team_chat_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat_select" ON team_chat_messages;
CREATE POLICY "chat_select" ON team_chat_messages FOR SELECT TO authenticated
  USING (created_at >= now() - interval '7 days');

DROP POLICY IF EXISTS "chat_insert" ON team_chat_messages;
CREATE POLICY "chat_insert" ON team_chat_messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "chat_update" ON team_chat_messages;
CREATE POLICY "chat_update" ON team_chat_messages FOR UPDATE TO authenticated
  USING (auth.uid() = sender_id) WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "chat_delete" ON team_chat_messages;
CREATE POLICY "chat_delete" ON team_chat_messages FOR DELETE TO authenticated
  USING (auth.uid() = sender_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

-- CHAT NOTIFICATIONS (@mentions)
CREATE TABLE IF NOT EXISTS chat_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  message_id uuid REFERENCES team_chat_messages(id) ON DELETE CASCADE,
  type text DEFAULT 'mention' CHECK (type IN ('mention','reply')),
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE chat_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat_notif_select" ON chat_notifications;
CREATE POLICY "chat_notif_select" ON chat_notifications FOR SELECT TO authenticated
  USING (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "chat_notif_insert" ON chat_notifications;
CREATE POLICY "chat_notif_insert" ON chat_notifications FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "chat_notif_update" ON chat_notifications;
CREATE POLICY "chat_notif_update" ON chat_notifications FOR UPDATE TO authenticated
  USING (auth.uid() = recipient_id) WITH CHECK (auth.uid() = recipient_id);

DROP POLICY IF EXISTS "chat_notif_delete" ON chat_notifications;
CREATE POLICY "chat_notif_delete" ON chat_notifications FOR DELETE TO authenticated
  USING (auth.uid() = recipient_id);

-- AI CHAT HISTORY (2-day rolling)
CREATE TABLE IF NOT EXISTS ai_chat_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_chat_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_history_select" ON ai_chat_history;
CREATE POLICY "ai_history_select" ON ai_chat_history FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND created_at >= now() - interval '2 days');

DROP POLICY IF EXISTS "ai_history_insert" ON ai_chat_history;
CREATE POLICY "ai_history_insert" ON ai_chat_history FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ai_history_update" ON ai_chat_history;
CREATE POLICY "ai_history_update" ON ai_chat_history FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ai_history_delete" ON ai_chat_history;
CREATE POLICY "ai_history_delete" ON ai_chat_history FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

-- APPROVAL REQUESTS
CREATE TABLE IF NOT EXISTS approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES profiles(id),
  action_type text NOT NULL CHECK (action_type IN ('add','update','delete')),
  target_table text NOT NULL,
  target_id uuid,
  payload jsonb NOT NULL DEFAULT '{}',
  status text DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "approvals_select" ON approval_requests;
CREATE POLICY "approvals_select" ON approval_requests FOR SELECT TO authenticated
  USING (auth.uid() = requester_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "approvals_insert" ON approval_requests;
CREATE POLICY "approvals_insert" ON approval_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id);

DROP POLICY IF EXISTS "approvals_update" ON approval_requests;
CREATE POLICY "approvals_update" ON approval_requests FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "approvals_delete" ON approval_requests;
CREATE POLICY "approvals_delete" ON approval_requests FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

-- BACKUP LOGS
CREATE TABLE IF NOT EXISTS backup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL CHECK (status IN ('success','failed','running')),
  file_name text,
  drive_link text,
  file_size_kb numeric,
  error_message text,
  triggered_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE backup_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "backup_logs_select" ON backup_logs;
CREATE POLICY "backup_logs_select" ON backup_logs FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "backup_logs_insert" ON backup_logs;
CREATE POLICY "backup_logs_insert" ON backup_logs FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "backup_logs_update" ON backup_logs;
CREATE POLICY "backup_logs_update" ON backup_logs FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('super_admin','admin')));

DROP POLICY IF EXISTS "backup_logs_delete" ON backup_logs;
CREATE POLICY "backup_logs_delete" ON backup_logs FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'super_admin'));

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_boq_records_project ON boq_records(project_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON team_chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_notif_recipient ON chat_notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_ai_history_user ON ai_chat_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_approval_status ON approval_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Insert default company settings
INSERT INTO company_settings (company_name, currency, currency_symbol)
SELECT 'Solar EPC Company', 'BDT', '৳'
WHERE NOT EXISTS (SELECT 1 FROM company_settings);
