# KingPlus — Interactive 3D Clothes Rack E-Commerce Store

Custom full-stack **Next.js (App Router)** storefront crafted for **Hostinger Unlimited Web Hosting (Node.js + MySQL)** — featuring an interactive 3D clothes rack inspired by modern studio shopping experiences, zero generic Shopify theme bloat, full COD order management, courier CSV export, and server-side **Meta Pixel + Conversions API (CAPI)** deduplicated tracking.

## Key Features
- **Interactive 3D Clothes Rack (`/`)**: Warm studio backdrop (`#F5F3EE`), walnut/metal wardrobe rail, swaying garments with realistic price hang-tags, smooth depth-of-field side blur, vertical color swatch rail, drag-to-tilt/flip **3D Studio View** revealing real macro waffle-knit fabric details and exact measurements.
- **1-Step Cash on Delivery Checkout**: Slide-out bag drawer, dynamic free-delivery threshold, server-side stock deduction, instant order code (`KP-...`), and optional 1-tap **Confirm on WhatsApp**.
- **Customer Order Tracking**: Live status lookup by Order Code + last 4 phone digits.
- **Admin Dashboard (`/admin`)**:
  - Secure `HttpOnly` signed session cookie login
  - Revenue, total orders, pending count, and active rack stats
  - Order management (`pending → confirmed → dispatched → delivered / cancelled`), courier & tracking numbers
  - **1-Click Courier CSV Export** (ready for PostEx, TCS, Leopards, Trax)
  - Full Product & Size Stock Manager + Image Uploader (new garments appear on the 3D rack instantly)
  - Live Meta Pixel ID, CAPI Access Token, Test Event Code, shipping fee & marquee settings
- **Meta Pixel + Conversions API (CAPI)**: Deduplicated `ViewContent`, `AddToCart`, `InitiateCheckout`, and `Purchase` events using shared `event_id` + SHA-256 hashed PII.
- **Dual Database Engine**: Automatically uses **Hostinger MySQL** when `MYSQL_HOST`, `MYSQL_USER`, and `MYSQL_DATABASE` are set (with auto-schema creation and initial seeding). Falls back seamlessly to a local JSON file (`data/store.json`) if DB variables are not yet configured.

## Deploy on Hostinger (Web App — Node.js)

1. In Hostinger hPanel → **Add Website** → **Web app** → **Import your Git repository**.
2. Connect GitHub (or paste repository URL) and select `main`.
3. Hostinger automatically detects **Next.js** and runs:
   - Build command: `npm run build`
   - Start command: `npm run start`
4. Create a MySQL database in Hostinger (**Databases → MySQL Databases**).
5. Add these **Environment Variables** in Hostinger hPanel → Node.js App Settings (see `.env.example`):
   ```env
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_USER=your_db_user
   MYSQL_PASSWORD=your_db_password
   MYSQL_DATABASE=your_db_name
   ADMIN_PASSWORD=your-strong-admin-password
   SESSION_SECRET=random-32-character-secret-string
   NEXT_PUBLIC_SITE_URL=https://yourdomain.com
   NEXT_PUBLIC_WHATSAPP_NUMBER=923001234567
   NEXT_PUBLIC_META_PIXEL_ID=
   META_CAPI_ACCESS_TOKEN=
   ```
6. Click **Redeploy** — tables and the 6 KingPlus Thermal Henley colorways seed automatically on first visit! *(You can also manually import `database/schema.sql` via phpMyAdmin if preferred.)*

## Local Development

```bash
npm install
npm run dev
```

Visit:
- Storefront: `http://localhost:3000`
- Admin Panel: `http://localhost:3000/admin` (temporary default password when `ADMIN_PASSWORD` is unset: `kingplus-admin-2026` — always change in production!)
- Health Check: `http://localhost:3000/api/health`
