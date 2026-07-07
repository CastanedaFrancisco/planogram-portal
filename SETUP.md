# Planogram Portal - Setup & Deployment Guide

## Overview

The **Planogram Portal** is a multi-stakeholder validation system for coordinating planogram sign-offs across retailers, distributors, and manufacturers. This guide covers setup, configuration, and deployment.

## Tech Stack

- **Frontend:** React 18 + Vite
- **Backend:** Supabase (PostgreSQL + Auth + Storage)
- **Styling:** Tailwind CSS
- **Auth:** Supabase Email/Password (with SSO stub for future enhancement)
- **File Storage:** Supabase Storage for PDFs and planogram files

## Prerequisites

- Node.js 16+ and npm 7+
- A Supabase account (free tier works for development/testing)
- Supabase project already created

## Step 1: Clone and Install Dependencies

```bash
cd planogram-portal
npm install
```

## Step 2: Set Up Supabase Project

### Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and sign in
2. Create a new project
3. Note your **Project URL** and **Anon Key** (found in Settings > API)

### Create Database Schema
1. In Supabase, go to **SQL Editor**
2. Create a new query
3. Copy the entire contents of `supabase_migration.sql` and paste it into the editor
4. Click **Run** to execute the migration

This will create all tables, indexes, and RLS policies.

### Create Storage Bucket
1. In Supabase, go to **Storage**
2. Create a new bucket called `planogram-files`
3. Set it to **Public** (for now; we'll add RLS policies later)
4. Create folders:
   - `/projects`
   - `/temp`

## Step 3: Configure Environment Variables

### Create `.env.local` file in the project root

```bash
# Copy from the example
cp .env.local.example .env.local

# Edit .env.local and fill in your Supabase credentials
```

### Fill in your credentials

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-from-supabase
```

## Step 4: Seed Initial Data (Development Only)

To test the app, create some test users and organizations:

### Run a Supabase SQL query with the following seed data:

```sql
-- Insert test organizations
INSERT INTO organizations (name, org_type, contact_name, contact_email, contact_phone)
VALUES 
  ('Acme Retailers Inc', 'retailer', 'John Retailer', 'john@acme-retailers.com', '555-0001'),
  ('Reyes Coca-Cola', 'distributor', 'Bob Distributor', 'bob@reyesco.com', '555-0002'),
  ('Coca-Cola North America', 'manufacturer', 'Alice Mfg', 'alice@coca-cola.com', '555-0003');

-- Insert test users (you'll need to create these via Supabase Auth first, then link them)
-- For now, manually create users in Supabase Auth, then insert profiles here
INSERT INTO users (id, org_id, role, name, email, phone)
VALUES 
  ('user-uuid-1', (SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'), 'retailer', 'Sarah Retailer', 'sarah@acme.com', '555-1001'),
  ('user-uuid-2', (SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'), 'admin', 'Admin Alice', 'admin@acme.com', '555-1002'),
  ('user-uuid-3', (SELECT id FROM organizations WHERE name = 'Reyes Coca-Cola'), 'distributor_bottler', 'Dave Distributor', 'dave@reyesco.com', '555-1003'),
  ('user-uuid-4', (SELECT id FROM organizations WHERE name = 'Coca-Cola North America'), 'manufacturer_rep', 'Emma Manufacturer', 'emma@coca-cola.com', '555-1004');

-- Insert test stores
INSERT INTO stores (retailer_org_id, store_number, name, address, market, region, banner, is_reset_store)
VALUES 
  ((SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'), '001', 'Acme Downtown', '123 Main St, Denver, CO', 'Denver', 'Mountain', 'Acme', TRUE),
  ((SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'), '002', 'Acme Midtown', '456 Oak Ave, Denver, CO', 'Denver', 'Mountain', 'Acme', TRUE),
  ((SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'), '003', 'Acme North', '789 Pine Rd, Boulder, CO', 'Boulder', 'Mountain', 'Acme', FALSE);

-- Insert test planogram project
INSERT INTO planogram_projects (name, retailer_org_id, deadline, status, created_by)
VALUES 
  ('Q3 2026 Cooler Reset', 
   (SELECT id FROM organizations WHERE name = 'Acme Retailers Inc'),
   '2026-09-30 17:00:00+00:00',
   'active',
   'user-uuid-2');

-- Insert store assignments (validators assigned to stores)
INSERT INTO store_assignments (store_id, user_id)
VALUES 
  ((SELECT id FROM stores WHERE store_number = '001'), 'user-uuid-3'),
  ((SELECT id FROM stores WHERE store_number = '001'), 'user-uuid-4'),
  ((SELECT id FROM stores WHERE store_number = '002'), 'user-uuid-3'),
  ((SELECT id FROM stores WHERE store_number = '003'), 'user-uuid-4');

-- Insert sample products for autocomplete
INSERT INTO products (sku, name, category)
VALUES
  ('SKU-001', 'Coca-Cola 20oz', 'Beverages'),
  ('SKU-002', 'Sprite 12-pack', 'Beverages'),
  ('SKU-003', 'Dasani Water 24-pack', 'Beverages'),
  ('SKU-004', 'Fanta Orange 6-pack', 'Beverages'),
  ('SKU-005', 'Minute Maid OJ', 'Juices');
```

### To Create Test Users via Supabase Auth:

1. Go to **Authentication > Users** in Supabase
2. Click **Add User**
3. Create test users (e.g., `retailer@acme.com`, `distributor@reyes.com`, `admin@acme.com`)
4. Set a password (e.g., "password")
5. Copy the user IDs returned and use them in the INSERT statements above

## Step 5: Run the Development Server

```bash
npm run dev
```

The app will start at `http://localhost:5173`

### Test Login Credentials

- **Retailer:** retailer@acme.com / password
- **Distributor:** distributor@reyes.com / password
- **Admin:** admin@acme.com / password

## Project Structure

```
planogram-portal/
├── src/
│   ├── components/
│   │   ├── Layout.jsx           # Main layout with sidebar navigation
│   │   ├── ProtectedRoute.jsx   # Role-based route protection
│   ├── context/
│   │   ├── AuthContext.jsx      # Auth state and methods
│   ├── lib/
│   │   ├── supabaseClient.js    # Supabase client config
│   ├── pages/
│   │   ├── Login.jsx            # Login page
│   │   ├── Dashboard.jsx        # Home/dashboard
│   │   ├── Stores.jsx           # Store list view
│   │   ├── StoreValidation.jsx  # Core validation form
│   │   ├── PlaceholderPage.jsx  # Stub pages
│   ├── App.jsx                  # Main routing
│   ├── main.jsx                 # Entry point
│   ├── App.css                  # Styles
│   ├── index.css                # Tailwind directives
├── supabase_migration.sql       # Database schema
├── tailwind.config.js           # Tailwind configuration
├── postcss.config.js            # PostCSS configuration
├── vite.config.js               # Vite configuration
├── .env.local.example           # Environment template
└── package.json
```

## Core Features Implemented (v1)

✅ **Authentication**
- Email/password login via Supabase Auth
- Role-based access control (Admin, Retailer, Distributor, Manufacturer Rep)
- Protected routes with role checks

✅ **Dashboard**
- Overview of stores needing attention
- Validation submission stats
- Quick links to core features

✅ **Store Management**
- Store list view with filtering (by store #, market, banner)
- Store detail page with active projects and deadlines

✅ **Validation Form** (Core Workflow)
- Line-item changes (Add, Delete, Swap, Change Space, Housekeeping, Comments)
- SKU/Item name with product catalog autocomplete
- General store-level comments
- "No changes needed" toggle
- Save as Draft / Submit buttons
- Deadline enforcement (form locks after deadline)

✅ **Planogram Files**
- File preview metadata display
- Download links
- Version tracking

✅ **Database**
- Postgres schema with 12 tables + indexes
- Row-Level Security (RLS) policies for all roles
- Audit trail support

## Future Enhancements (v2+)

- 📋 Reports module (Complete, Adds Only, Deletes Only, etc.)
- 📊 Real-time dashboards with Supabase Realtime
- 📄 PDF preview in-app (react-pdf integration)
- 🔐 Microsoft SSO integration
- 💾 Bulk file upload
- 📧 Email notifications
- 🎥 Training videos and help content
- 🔧 Admin panel (user management, store admin, project management)
- 📱 Mobile responsiveness enhancements
- 🗂️ Support ticket system
- 📞 Key contacts directory

## Deployment

### Deploy to Vercel (Recommended for Frontend)

1. **Connect GitHub repository to Vercel**
   ```bash
   # Push your code to GitHub first
   git remote add origin https://github.com/your-repo.git
   git push -u origin main
   ```

2. **Create Vercel project**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Select your GitHub repository
   - Set environment variables:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
   - Click "Deploy"

3. **Update Supabase CORS settings**
   - Go to Supabase project settings
   - Under **API**, set allowed origins to your Vercel URL

### Deploy Supabase (Already Cloud-Hosted)

Supabase is fully managed, so your database is already deployed. Just ensure:
- Production database backup is enabled (in Settings)
- Row-Level Security policies are enforced (already configured)

## Security Considerations

⚠️ **Important:**
- RLS policies are enforced at the database level—no user can bypass them even with direct API access
- Supabase automatically encrypts data in transit (HTTPS)
- Anon key is public (safe); service role key should never be exposed
- Enable database backups in production
- Test RLS policies in staging before production

## Troubleshooting

### "Missing Supabase environment variables"
- Check that `.env.local` exists and contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart dev server after adding env vars

### "Auth failed" or "Could not fetch user profile"
- Verify the user exists in Supabase Auth **and** has a profile in the `users` table
- Check RLS policies on the `users` table

### "Cannot submit validation"
- Verify the deadline has not passed
- Check that you are assigned to that store (in `store_assignments`)

### Files not uploading
- Verify `planogram-files` bucket exists and is public
- Check storage path format: `projects/{project_id}/stores/{store_id}/{filename}`

## Next Steps

1. **Test the core workflow end-to-end** with test users
2. **Customize test data** with real store numbers and products
3. **Configure Supabase Storage** for your file structure
4. **Deploy to Vercel** when ready
5. **Gather feedback** from stakeholders on v1 features
6. **Plan v2 enhancements** (Reports, Realtime, SSO, etc.)

## Support

For Supabase issues, see: https://supabase.com/docs
For React/Vite questions, see: https://vite.dev, https://react.dev

---

**Portal v1.0** | July 2026
