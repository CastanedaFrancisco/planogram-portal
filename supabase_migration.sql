-- Planogram Portal - Supabase Schema Migration
-- Execute this in Supabase SQL Editor

-- Organizations
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('retailer', 'distributor', 'manufacturer', 'admin')),
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT auth.uid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'retailer', 'distributor_bottler', 'manufacturer_rep')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(email)
);

-- Stores
CREATE TABLE stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  store_number TEXT NOT NULL,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  market TEXT,
  region TEXT,
  banner TEXT,
  is_new_store BOOLEAN DEFAULT FALSE,
  is_reset_store BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(retailer_org_id, store_number)
);

-- Store Assignments
CREATE TABLE store_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(store_id, user_id)
);

-- Planogram Projects
CREATE TABLE planogram_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  retailer_org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  deadline TIMESTAMP WITH TIME ZONE NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('planning', 'active', 'closed', 'archived')),
  created_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Planogram Files
CREATE TABLE planogram_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES planogram_projects(id) ON DELETE CASCADE,
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'psa', 'other')),
  storage_path TEXT NOT NULL,
  file_size_bytes INT,
  version INT DEFAULT 1,
  uploaded_by UUID NOT NULL REFERENCES users(id),
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_modified TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(project_id, store_id, file_name)
);

-- Products
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Validations
CREATE TABLE validations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES planogram_projects(id) ON DELETE CASCADE,
  submitted_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  no_changes_needed BOOLEAN DEFAULT FALSE,
  general_comments TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(store_id, project_id, submitted_by_user_id)
);

-- Validation Items
CREATE TABLE validation_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_id UUID NOT NULL REFERENCES validations(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('add', 'delete', 'swap', 'change_space', 'housekeeping', 'comment_only')),
  item_name TEXT,
  sku TEXT REFERENCES products(sku),
  exchange_type TEXT CHECK (exchange_type IN ('by_moving_space', 'because', 'comments_only', NULL)),
  swap_item_name TEXT,
  swap_sku TEXT REFERENCES products(sku),
  comments TEXT,
  priority_order INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reset Dates
CREATE TABLE reset_dates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES planogram_projects(id) ON DELETE CASCADE,
  scheduled_reset_date DATE,
  actual_reset_date DATE,
  explanation_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(store_id, project_id)
);

-- Support Tickets
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Validation Audit Log
CREATE TABLE validation_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  validation_id UUID NOT NULL REFERENCES validations(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  changed_by UUID NOT NULL REFERENCES users(id),
  change_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE planogram_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE planogram_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE validation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reset_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE validation_audit_log ENABLE ROW LEVEL SECURITY;

-- Indexes for performance
CREATE INDEX idx_users_org_id ON users(org_id);
CREATE INDEX idx_stores_retailer_org_id ON stores(retailer_org_id);
CREATE INDEX idx_store_assignments_store_id ON store_assignments(store_id);
CREATE INDEX idx_store_assignments_user_id ON store_assignments(user_id);
CREATE INDEX idx_planogram_projects_retailer_org_id ON planogram_projects(retailer_org_id);
CREATE INDEX idx_planogram_projects_deadline ON planogram_projects(deadline);
CREATE INDEX idx_planogram_files_project_id ON planogram_files(project_id);
CREATE INDEX idx_planogram_files_store_id ON planogram_files(store_id);
CREATE INDEX idx_validations_store_id ON validations(store_id);
CREATE INDEX idx_validations_project_id ON validations(project_id);
CREATE INDEX idx_validations_submitted_by ON validations(submitted_by_user_id);
CREATE INDEX idx_validation_items_validation_id ON validation_items(validation_id);
CREATE INDEX idx_reset_dates_store_id ON reset_dates(store_id);
CREATE INDEX idx_reset_dates_project_id ON reset_dates(project_id);
CREATE INDEX idx_support_tickets_user_id ON support_tickets(user_id);

-- ============== ROW LEVEL SECURITY POLICIES ==============

-- ORGANIZATIONS: Admins see all; others see only their own
CREATE POLICY "orgs_admin_all" ON organizations
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "orgs_user_own" ON organizations
  FOR SELECT USING (
    id = (SELECT org_id FROM users WHERE users.id = auth.uid())
  );

-- USERS: Admins all; others see org members
CREATE POLICY "users_admin_all" ON users
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "users_own_org" ON users
  FOR SELECT USING (
    org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
  );

CREATE POLICY "users_own_profile" ON users
  FOR UPDATE USING (id = auth.uid());

-- STORES: Admins all; Retailers see own org stores; Validators see assigned stores
CREATE POLICY "stores_admin_all" ON stores
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "stores_retailer_own_org" ON stores
  FOR SELECT USING (
    retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid() AND users.role IN ('retailer', 'admin'))
  );

CREATE POLICY "stores_validator_assigned" ON stores
  FOR SELECT USING (
    id IN (
      SELECT store_id FROM store_assignments
      WHERE user_id = auth.uid()
    )
  );

-- STORE_ASSIGNMENTS: Admins all; Retailers see own org stores
CREATE POLICY "store_assignments_admin_all" ON store_assignments
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "store_assignments_retailer_view" ON store_assignments
  FOR SELECT USING (
    store_id IN (
      SELECT id FROM stores
      WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
    )
  );

-- PLANOGRAM_PROJECTS: Admins all; Retailers see own org projects
CREATE POLICY "projects_admin_all" ON planogram_projects
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "projects_retailer_own_org" ON planogram_projects
  FOR SELECT USING (
    retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
  );

-- PLANOGRAM_FILES: Admins all; Retailers manage own org's files; Validators can download if assigned to store
CREATE POLICY "files_admin_all" ON planogram_files
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "files_retailer_own_org" ON planogram_files
  FOR ALL USING (
    project_id IN (
      SELECT id FROM planogram_projects
      WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
    )
  );

CREATE POLICY "files_validator_assigned_store" ON planogram_files
  FOR SELECT USING (
    store_id IN (
      SELECT store_id FROM store_assignments WHERE user_id = auth.uid()
    )
  );

-- PRODUCTS: Everyone reads; Admins write
CREATE POLICY "products_all_read" ON products
  FOR SELECT USING (TRUE);

CREATE POLICY "products_admin_write" ON products
  FOR INSERT WITH CHECK (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

-- VALIDATIONS: Admins all; Retailers see stores in org; Validators see assigned stores
CREATE POLICY "validations_admin_all" ON validations
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "validations_retailer_own_stores" ON validations
  FOR SELECT USING (
    store_id IN (
      SELECT id FROM stores
      WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
    )
  );

CREATE POLICY "validations_validator_view_assigned_stores" ON validations
  FOR SELECT USING (
    store_id IN (SELECT store_id FROM store_assignments WHERE user_id = auth.uid())
  );

CREATE POLICY "validations_validator_insert_own" ON validations
  FOR INSERT WITH CHECK (
    submitted_by_user_id = auth.uid() AND
    store_id IN (SELECT store_id FROM store_assignments WHERE user_id = auth.uid())
  );

CREATE POLICY "validations_validator_update_own" ON validations
  FOR UPDATE USING (submitted_by_user_id = auth.uid());

-- VALIDATION_ITEMS: Admins all; inherit from validation visibility
CREATE POLICY "validation_items_admin_all" ON validation_items
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "validation_items_via_validation" ON validation_items
  FOR SELECT USING (
    validation_id IN (
      SELECT id FROM validations
      WHERE (
        EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin') OR
        store_id IN (SELECT id FROM stores WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())) OR
        store_id IN (SELECT store_id FROM store_assignments WHERE user_id = auth.uid())
      )
    )
  );

CREATE POLICY "validation_items_insert_own_validation" ON validation_items
  FOR INSERT WITH CHECK (
    validation_id IN (SELECT id FROM validations WHERE submitted_by_user_id = auth.uid())
  );

-- RESET_DATES: Admins all; Retailers see own stores; Validators see assigned
CREATE POLICY "reset_dates_admin_all" ON reset_dates
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "reset_dates_retailer_own_stores" ON reset_dates
  FOR SELECT USING (
    store_id IN (
      SELECT id FROM stores
      WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())
    )
  );

CREATE POLICY "reset_dates_validator_assigned" ON reset_dates
  FOR SELECT USING (
    store_id IN (SELECT store_id FROM store_assignments WHERE user_id = auth.uid())
  );

-- SUPPORT_TICKETS: Users see own; Admins see all
CREATE POLICY "support_admin_all" ON support_tickets
  FOR ALL USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "support_user_own" ON support_tickets
  FOR ALL USING (user_id = auth.uid());

-- VALIDATION_AUDIT_LOG: Admins all; Retailers/Validators see audit logs for their validations
CREATE POLICY "audit_log_admin_all" ON validation_audit_log
  FOR SELECT USING (
    EXISTS(SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
  );

CREATE POLICY "audit_log_via_validation" ON validation_audit_log
  FOR SELECT USING (
    validation_id IN (
      SELECT id FROM validations
      WHERE (
        store_id IN (SELECT id FROM stores WHERE retailer_org_id = (SELECT org_id FROM users WHERE users.id = auth.uid())) OR
        store_id IN (SELECT store_id FROM store_assignments WHERE user_id = auth.uid())
      )
    )
  );
