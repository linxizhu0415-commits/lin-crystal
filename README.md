# Lin Crystal DIY

Mobile-first MVP for a crystal bracelet DIY ordering website.

## Stack

- Next.js App Router + React + TypeScript
- Tailwind CSS
- Supabase Database + Supabase Storage
- Vercel-ready deployment

## File Structure

```text
.
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                    # Home page
│  │  ├─ diy/                        # Customer DIY page
│  │  ├─ admin/beads/                # Bead management
│  │  ├─ admin/orders/               # Order management
│  │  └─ api/                        # Server API routes
│  ├─ components/                    # Shared UI components
│  └─ lib/                           # Types, pricing, auth, Supabase helpers
├─ supabase/
│  ├─ schema.sql                     # Tables, indexes, RLS, storage bucket
│  └─ seed.sql                       # Optional starter beads
├─ .env.example
├─ package.json
├─ tailwind.config.ts
└─ README.md
```

## Pages

- `/` home page with brand intro and Start DIY button
- `/diy` customer bracelet builder
- `/admin/beads` bead CRUD and image upload
- `/admin/orders` order list, details and status updates

## Supabase Setup

1. Create a Supabase project.
2. Open Supabase SQL Editor.
3. Run `supabase/schema.sql`.
4. Optional: run `supabase/seed.sql` for starter beads.
5. Confirm Storage has a public bucket named `bead-images`.
6. Copy your project URL, anon key and service role key.

The app writes through Next.js API routes using `SUPABASE_SERVICE_ROLE_KEY`. Never expose that key in client-side code.

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_WHATSAPP_PHONE=97300000000
NEXT_PUBLIC_HANDMADE_FEE_BHD=2

SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_STORAGE_BUCKET=bead-images

ADMIN_PASSWORD=change-this-admin-password
ADMIN_SESSION_SECRET=change-this-long-random-secret
HANDMADE_FEE_BHD=2
```

`NEXT_PUBLIC_WHATSAPP_PHONE` should be in international format without spaces, for example `973xxxxxxxx`.

## Local Run

```bash
npm install
npm run dev
```

Open:

- Customer site: `http://localhost:3000`
- DIY page: `http://localhost:3000/diy`
- Admin panel: `http://localhost:3000/admin/beads`

Use `ADMIN_PASSWORD` from `.env.local` to log in.

## Deploy To Vercel

1. Push this project to GitHub.
2. Import the repository in Vercel.
3. Add all variables from `.env.example` in Vercel Project Settings.
4. Set `NEXT_PUBLIC_SITE_URL` to your Vercel domain, for example `https://lin-crystal-diy.vercel.app`.
5. Deploy.
6. Share the Vercel URL. Anyone with the link can open the website.

## MVP Notes

- Bracelet preview is 2D: selected bead images are clipped inside circles and arranged on an oval path.
- Share links store the selected bead order in the `designs` table and restore through `/diy?design=...`.
- Order totals are recalculated on the server from database bead prices.
- Admin auth is a simple password-protected cookie for MVP. For production, replace it with Supabase Auth and role checks.
