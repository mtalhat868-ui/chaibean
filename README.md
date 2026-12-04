# ChaiBean — Artisan Café & Roastery Management Suite

An enterprise-grade, full-stack café operations platform and digital roastery storefront. Engineered with **React 19**, **Vite**, **Tailwind CSS 4**, **Express 5**, and **MongoDB / Mongoose**, ChaiBean unifies an immersive customer-facing dining experience with a hardened, real-time administrative command desk.

---

## 1. Project Overview & Brand Story

### Brand Story

ChaiBean celebrates the harmonious union of authentic South Asian chai heritage and contemporary third-wave specialty coffee roasting. From small-batch cold-brewed glacé espressos and micro-textured oat flat whites to royal saffron doodh patti and crushed-pistachio Himalayan pink noon chai, every offering reflects artisanal dedication.

The digital platform bridges the physical café counter and online patrons:

- **Public Concierge**: Artisanal menu explorer with live pricing, table reservation concierge with opening-hour and past-date validation, interactive Glacé drinks showcase, real-time order tracking, and a customer quality feedback system.
- **Executive Operations Console**: A secured, audited administrative suite for live order preparation workflows, floor table reservations, catalog curation, promotional pricing engines, return/refund auditing, and financial telemetry.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Tier (React 19 + Vite + Tailwind CSS 4)"]
        UI_Public["Public Storefront & Concierge\n(/, /menu, /booking, /about, /track, /report)"]
        UI_Admin["Admin Management Suite\n(/admin/login, /admin/dashboard, /admin/*)"]
        State_Theme["Theme Engine & Toast Bus\n(Light/Dark Mode, WCAG AA)"]
    end

    subgraph Gateway ["Reverse Proxy & Security Gateway (Express 5)"]
        Helmet["Helmet (Strict CSP & Security Headers)"]
        RateLimit["Tiered Rate Limiters (Login, Submissions, Public Reads)"]
        CORS["CORS Whitelist Validation"]
        BodySanitizer["NoSQL Injection & Sanitizer Guard"]
        Compression["Compression (Gzip / Deflate)"]
        StaticUploads["Uploads Directory (/uploads) - WebP/PNG/JPEG"]
    end

    subgraph AuthSecurity ["Security & Authentication Tier"]
        RequireAdmin["requireAdmin Middleware (HMAC-SHA256 Token)"]
        BcryptHash["Bcrypt Password Verification"]
        LockoutGuard["Progressive Delay & 5-Attempt Lockout Guard"]
        RevocationList["RevokedToken Store (MongoDB TTL Index)"]
    end

    subgraph Services ["Application & Business Logic Tier"]
        CafeService["cafeData Service (Orders, Bookings, Menu, Sales)"]
        AuditService["auditLogger (Tamper-Resistant Security Event Stream)"]
        ProfileService["profileService (Owner Profile & Magic-Byte Avatar Validator)"]
        MenuCache["In-Memory Menu Cache (30s TTL with Mutation Invalidation)"]
    end

    subgraph Persistence ["Persistence Tier (MongoDB Atlas / Local)"]
        DB_MenuItems[("menuitems Collection")]
        DB_Orders[("orders Collection")]
        DB_Bookings[("bookings Collection")]
        DB_Reports[("reports Collection")]
        DB_Discounts[("discounts Collection")]
        DB_AdminProfile[("adminprofiles Collection")]
        DB_RevokedTokens[("revokedtokens Collection (TTL Index)")]
    end

    UI_Public --> Gateway
    UI_Admin --> Gateway
    Gateway --> Helmet --> RateLimit --> CORS --> Compression --> BodySanitizer
    BodySanitizer --> AuthSecurity
    AuthSecurity --> Services
    Services --> MenuCache
    Services --> Persistence
```

---

## 3. Technology Stack Matrix

| Layer                  | Technology                  | Version | Rationale & Architectural Choice                                                                                                    |
| :--------------------- | :-------------------------- | :------ | :---------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend Framework** | React                       | 19.x    | Leverages React 19 concurrent features, transition hooks, modern JSX transform, and high-performance DOM reconciliation.            |
| **Build Tool**         | Vite                        | 8.x     | Next-generation bundling with instant HMR, native ES modules, Rolldown runtime, and optimized multi-chunk code splitting.           |
| **Styling & Tokens**   | Tailwind CSS                | 4.x     | Next-gen CSS-first theme configuration (`@theme`), CSS variables for tokens, reduced bundle overhead, and zero configuration drift. |
| **Icons & Media**      | Lucide React                | Latest  | Consistent 24px/16px vector icon set across both public and admin interfaces with tree-shaking support.                             |
| **Animation**          | Motion / AOS                | Latest  | High frame-rate hardware-accelerated animations with automatic `prefers-reduced-motion` compliance.                                 |
| **Backend Server**     | Express                     | 5.x     | Modern asynchronous route handlers, improved error propagation, native Promise support, and battle-tested middleware ecosystem.     |
| **Database ODM**       | Mongoose                    | 8.x     | Strictly typed schemas, indexing, validation rules, sequence generators, and atomic document updates for MongoDB.                   |
| **Database**           | MongoDB                     | 7.x+    | Document database ideally suited for nested order items, dynamic discount schedules, and TTL index-based session revocations.       |
| **Security Suite**     | Helmet / Bcrypt / RateLimit | Latest  | Defense-in-depth: CSP headers, bcrypt password hashing, token revocation, IP rate limiting, and NoSQL sanitization.                 |
| **Testing**            | Vitest & Supertest          | Latest  | Automated ESM test runner with native module support and end-to-end HTTP integration assertion.                                     |

### React Concepts & Hooks Used

- **`useState`**: Local UI state for menu filters, booking form steps, theme toggles, modal visibility, and credential forms.
- **`useEffect`**: Lifecycle synchronization for API fetching, theme class toggling, session expiry checks, scroll-to-top on route change, and AOS initialization.
- **`useMemo`**: Memoized category counts and filtered menu search results in `Menu.jsx` to avoid unnecessary recalculations.
- **`useRef`**: Direct DOM references for file upload inputs (`OwnerProfileModal.jsx`), outside-click detection for search/notifications (`AdminShell.jsx`), and form focus management.
- **React Router (`createBrowserRouter`, `useLocation`, `useNavigate`, `useOutletContext`)**: Client-side routing, nested admin layout outlets, and cross-route theme synchronization.
- **Code Splitting (`React.lazy` & `Suspense`)**: Lazy-loaded secondary public pages and admin dashboard modules with a lightweight `PageLoader` fallback, while keeping `Home` statically bundled for instant first paint.

---

## 4. Setup & Installation Guide

### Prerequisites

- **Node.js**: `v20.x` or `v22.x` LTS recommended (`v18.x` minimum).
- **npm**: `v9.x` or `v10.x`.
- **MongoDB**: Local MongoDB instance or MongoDB Atlas cluster connection URI.

### Step 1: Clone and Configure Environment

```bash
# Clone the repository
git clone https://github.com/your-username/chaibean.git
cd chaibean

# Create server environment file from template
cp server/.env.example server/.env
```

### Step 2: Configure Environment Variables

Edit `server/.env` with your deployment values:

```ini
# Server Port & Mode
PORT=5000
NODE_ENV=development

# Database Configuration
MONGO_URI=mongodb://localhost:27017/chaibean

# Cryptographic Session Key (Minimum 32 random characters required)
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SESSION_SECRET=your_generated_random_64_character_hex_session_secret_key_here

# Administrator Credentials (Bootstrap fallback; authoritative credentials are stored in MongoDB)
ADMIN_USERNAME=admin
# ADMIN_PASSWORD_HASH is only used as a first-time initial fallback.
# The primary admin password hash is stored in MongoDB (AdminProfile collection).
# To set or reset the admin password directly at any time, run:
#   npm run set-admin-password
# Or generate a bcrypt hash with: node -e "console.log(require('bcryptjs').hashSync('YourSecurePassword', 10))"
ADMIN_PASSWORD_HASH=$2a$10$abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGH

# Security & CORS Whitelist (comma-separated origins)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5000,http://127.0.0.1:5173

# Reverse Proxy Trust (1 for single reverse proxy like Nginx/Cloudflare, 0 for direct)
TRUST_PROXY=1

# Local Development Fallback (Set to true only when testing without an active MongoDB connection)
DEMO_MODE=false
```

### Step 3: Install Dependencies

```bash
# Install client dependencies
cd client
npm install

# Install server dependencies
cd ../server
npm install
```

### Step 4: Seed Initial Products

```bash
# Seed curated craft coffees, chais, cold drinks, and snacks into MongoDB
cd ../server
node seed.js
```

### Step 5: Start Development Servers

```bash
# Terminal 1: Start Express API server (runs on port 5000)
cd server
npm start

# Terminal 2: Start Vite Client (runs on port 5173)
cd client
npm run dev
```

Visit `http://localhost:5173` to view the public site, or `http://localhost:5173/admin/login` to access the Admin Console.

---

## 5. Automated Testing & Verification

The suite includes an end-to-end automated test runner covering authentication, rate limiting, validation rules, and authorization barriers:

```bash
# Run server test suite (13 passing security and integration tests)
cd server
npm test

# Run client linter (0 errors, 0 warnings enforced)
cd ../client
npm run lint

# Run client production build (optimized Rolldown chunks)
npm run build
```

---

## 6. Comprehensive Page Catalog

### Public Storefront

| Page URL   | Access Level | Description                                          | Key Components & Features                                                                                                                                                   |
| :--------- | :----------- | :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`        | Public       | Brand landing page and coffee experience showcase.   | Hero drink switcher (Glacé collection), floating beans canvas, live menu preview, interactive table booking concierge, customer spotlight quotes, and roastery credentials. |
| `/menu`    | Public       | Full craft beverages and snacks catalog.             | Category filtering (Coffee, Chai, Cold Drinks, Snacks), live promotional discount badges, item ingredients modal, and instant reservation pre-fill.                         |
| `/booking` | Public       | Dedicated table reservation portal.                  | Real-time date picker (rejects past dates), opening-hour selector (08:00–23:00), guest count counter, honeypot bot trap, and confirmation ticket generator.                 |
| `/track`   | Public       | Order status tracker for takeaway and floor orders.  | Real-time status lookup by Order Number (`CB-YYYY-XXXXXX`) and customer phone/email, itemized receipt, preparation stage timeline, and customer notes.                      |
| `/report`  | Public       | Quality assurance, inquiries, and customer feedback. | Category selector (Service, Quality, Delivery, Suggestion), email/phone validation, honeypot spam protection, and unique report tracking ID.                                |
| `/about`   | Public       | Roastery heritage, philosophy, and artisan team.     | Coffee bean origins, brewing rituals, sustainability commitments, master roaster biography, and physical location maps.                                                     |
| `*` (404)  | Public       | Branded fallback for nonexistent routes.             | Custom coffee-themed 404 illustration, clear navigation links back to the home page or menu.                                                                                |

### Administrative Command Desk

| Page URL           | Access Level         | Description                                   | Key Components & Features                                                                                                                                               |
| :----------------- | :------------------- | :-------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/admin/login`     | Public / Admin Guard | Hardened administrative access gateway.       | Split-screen branding, show/hide password toggle, Caps Lock warning indicator, "Remember Username" toggle, lockout cooldown timer, and session expiry alerts.           |
| `/admin/dashboard` | Protected (Admin)    | Executive overview and live telemetry desk.   | Real-time database telemetry stream, lifetime & monthly gross sales KPI cards, active floor order queue with one-click status transitions, and security audit log feed. |
| `/admin/orders`    | Protected (Admin)    | Floor, counter, and online orders command.    | Multi-status filtering (Pending, Confirmed, Completed, Rejected, Cancelled), CSV data export, customer SMS dispatch modal, and ConfirmDialog status updates.            |
| `/admin/bookings`  | Protected (Admin)    | Floor seating and reservation management.     | Cloud sync badge, table/cards view mode switch, date range filter (All, Today, Upcoming), status toggles, and CSV reservation export.                                   |
| `/admin/products`  | Protected (Admin)    | Menu catalog curation desk.                   | Add/edit modal with image preview and sample gallery, availability toggle switch, ConfirmDialog item deletion, and CSV catalog export.                                  |
| `/admin/discounts` | Protected (Admin)    | Promotional campaign engine.                  | Percentage discount calculator, start/end date validation, campaign notes, active offer revoking with ConfirmDialog, and CSV export.                                    |
| `/admin/customers` | Protected (Admin)    | Patron directory and lifetime value registry. | Current month active guests vs historical archive, total visits, total spend tracking, and CSV patron export.                                                           |
| `/admin/returns`   | Protected (Admin)    | Order reversal and refund audit ledger.       | Cancellation tracking, return reason logging, refund authorization workflow, and CSV export.                                                                            |
| `/admin/sales`     | Protected (Admin)    | Financial reporting and revenue trends.       | 5 redesigned metric cards (Lifetime, Current Month, Previous Month, Daily Average, Active Month Orders), SVG monthly sales trend graph, and CSV export.                 |
| `/admin/security`  | Protected (Admin)    | Account & Security settings console.          | View and update MongoDB-backed login username, change password with strength meter & current password verification, and inspect active session security.                |
| `/admin/logs`      | Protected (Admin)    | Tamper-resistant security audit log stream.   | Category filtering (Auth, Menu, Booking, Security), event severity badges, client IP tracking, expandable detail payloads, and CSV audit export.                        |

---

## 7. Full API Reference

All protected administrative endpoints require a valid `Bearer <token>` HTTP header or authenticated `cb_admin_token` cookie.

### Public Endpoints

| Method | Endpoint                   | Description                                  | Request Payload                                                                 | Response Codes                   |
| :----- | :------------------------- | :------------------------------------------- | :------------------------------------------------------------------------------ | :------------------------------- |
| `GET`  | `/api/menu`                | Retrieve active public menu offerings.       | None                                                                            | `200 OK`                         |
| `POST` | `/api/bookings`            | Submit a table reservation request.          | `{ name, phone, date, time, guests, note?, _gotcha? }`                          | `201 Created`, `400 Bad Request` |
| `POST` | `/api/orders`              | Place a customer online order.               | `{ customerName, customerPhone, tableNumber, items: [...] }`                    | `201 Created`, `400 Bad Request` |
| `GET`  | `/api/orders/:orderNumber` | Track an active order by public sequence ID. | None                                                                            | `200 OK`, `404 Not Found`        |
| `POST` | `/api/reports`             | Submit quality feedback or complaint.        | `{ customerName, customerEmail?, customerPhone?, category, message, _gotcha? }` | `201 Created`, `400 Bad Request` |
| `GET`  | `/api/health`              | Service and MongoDB health probe.            | None                                                                            | `200 OK`                         |

### Protected Administrative Endpoints

| Method   | Endpoint                          | Description                                                         | Request Payload                                                | Response Codes                                                |
| :------- | :-------------------------------- | :------------------------------------------------------------------ | :------------------------------------------------------------- | :------------------------------------------------------------ |
| `POST`   | `/api/admin/login`                | Authenticate administrator and establish session.                   | `{ username, password }`                                       | `200 OK`, `400 Bad Request`, `429 Too Many Requests`          |
| `POST`   | `/api/admin/logout`               | Invalidate token and blacklist server-side.                         | None                                                           | `200 OK`                                                      |
| `GET`    | `/api/admin/verify`               | Verify active session status and token validity.                    | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `GET`    | `/api/admin/profile`              | Retrieve owner profile data and avatar.                             | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `PUT`    | `/api/admin/profile`              | Update owner profile and upload new avatar.                         | `{ ownerName, designation, email, avatarUrl }`                 | `200 OK`, `400 Bad Request`                                   |
| `POST`   | `/api/admin/credentials/username` | Update owner login username in MongoDB (requires current password). | `{ currentPassword, newUsername }`                             | `200 OK`, `400 Bad Request`, `401 Unauthorized`               |
| `POST`   | `/api/admin/change-password`      | Change owner password (bcrypt hashed) and revoke active session.    | `{ currentPassword, newPassword }`                             | `200 OK`, `400 Bad Request`, `401 Unauthorized`, `429 Locked` |
| `GET`    | `/api/admin/orders`               | List café orders with optional status filter.                       | Query: `?status=pending&search=...`                            | `200 OK`, `401 Unauthorized`                                  |
| `PATCH`  | `/api/admin/orders/:id/status`    | Advance order state via strict transition machine.                  | `{ status: "confirmed" \| "completed" \| "rejected" }`         | `200 OK`, `400 Bad Request`                                   |
| `POST`   | `/api/admin/orders/:id/message`   | Dispatch verified SMS notice to customer.                           | `{ message: string }`                                          | `200 OK`, `400 Bad Request`                                   |
| `GET`    | `/api/admin/bookings`             | List table reservations.                                            | Query: `?limit=100`                                            | `200 OK`, `401 Unauthorized`                                  |
| `PATCH`  | `/api/admin/bookings/:id`         | Update reservation status.                                          | `{ status: "confirmed" \| "cancelled" }`                       | `200 OK`, `400 Bad Request`                                   |
| `GET`    | `/api/admin/menu`                 | List complete catalog including hidden items.                       | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `POST`   | `/api/admin/menu`                 | Create a new artisan menu item.                                     | `{ name, category, price, description, image, isAvailable }`   | `201 Created`, `400 Bad Request`                              |
| `PUT`    | `/api/admin/menu/:id`             | Update an existing menu item.                                       | Whitelisted item fields                                        | `200 OK`, `400 Bad Request`                                   |
| `PATCH`  | `/api/admin/menu/:id/toggle`      | Toggle item availability on/off.                                    | None                                                           | `200 OK`, `404 Not Found`                                     |
| `DELETE` | `/api/admin/menu/:id`             | Remove an item from the menu.                                       | None                                                           | `200 OK`, `404 Not Found`                                     |
| `GET`    | `/api/admin/discounts`            | List active and historical discounts.                               | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `POST`   | `/api/admin/discounts`            | Apply scheduled promotional discount.                               | `{ menuItemId, discountPercentage, startDate, endDate, note }` | `201 Created`, `400 Bad Request`                              |
| `PATCH`  | `/api/admin/discounts/:id/revoke` | Revoke active discount and restore pricing.                         | None                                                           | `200 OK`, `404 Not Found`                                     |
| `GET`    | `/api/admin/sales`                | Compute audited revenue and order statistics.                       | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `GET`    | `/api/admin/customers`            | Retrieve patron directory and visit metrics.                        | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `GET`    | `/api/admin/reports`              | List feedback and complaint tickets.                                | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `PATCH`  | `/api/admin/reports/:id`          | Resolve report with management notes.                               | `{ status: "in-review" \| "resolved", adminNotes }`            | `200 OK`, `400 Bad Request`                                   |
| `GET`    | `/api/admin/returns`              | List cancelled or returned order tickets.                           | None                                                           | `200 OK`, `401 Unauthorized`                                  |
| `PATCH`  | `/api/admin/returns/:id`          | Update return status and refund authorization.                      | `{ status, returnStatus, returnReason }`                       | `200 OK`, `400 Bad Request`                                   |
| `GET`    | `/api/admin/logs`                 | Query security telemetry audit stream.                              | Query: `?limit=100&category=...`                               | `200 OK`, `401 Unauthorized`                                  |

---

## 8. Security Architecture & Threat Mitigations

ChaiBean implements defense-in-depth principles across the entire application lifecycle:

1. **Separation of Secrets**:
   - The session token is signed using an independent, random `SESSION_SECRET` (at least 32 characters). The server refuses to boot if `SESSION_SECRET` is missing or insufficient.
   - Admin credentials are stored strictly as salted **bcrypt hashes** (`ADMIN_PASSWORD_HASH`). No plaintext passwords exist in runtime environments or source code.
2. **Reverse Proxy & Client IP Integrity**:
   - Express is configured with `app.set('trust proxy', ...)` to prevent IP spoofing via malicious `X-Forwarded-For` headers.
   - All rate-limiting and audit telemetry reads genuine socket/proxy addresses via `req.ip`.
3. **Brute-Force & Lockout Defense**:
   - Progressive per-IP delays coupled with an automated 5-attempt account lockout window (15 minutes).
   - Unknown usernames execute a constant-time dummy hash comparison to neutralize side-channel timing attacks.
4. **Token Lifecycle & Revocation**:
   - Sessions expire strictly after 30 minutes. Stamped cryptographic timestamps prevent expiration bypass on page reloads.
   - Revoked tokens are persisted to MongoDB (`RevokedToken` model) backed by an automatic TTL expiry index (`expireAfterSeconds: 0`), preventing revoked token reuse across server restarts.
5. **NoSQL Injection & Parameter Sanitization**:
   - Recursive sanitization intercepts both `req.body` and `req.query`, stripping operator keys (`$where`, `$gt`, `.` path navigation) before passing to controllers.
6. **File Upload Hardening**:
   - Profile avatar uploads are restricted to PNG, JPEG, and WebP formats with binary magic-byte header validation. SVG files are strictly prohibited to prevent embedded script execution (XSS).
   - Images are saved as discrete binary files on disk under `/uploads/`, preventing database bloating.
7. **Content Security Policy (CSP) & Headers**:
   - Helmet enforces strict CSP directives allowing only vetted resources (Unsplash CDN, Google Fonts, local scripts).
   - Admin routes explicitly emit `Cache-Control: no-store, no-cache, must-revalidate` headers to prevent sensitive telemetry caching in browser histories or shared caches.
8. **Spam & Bot Traps**:
   - Public booking and report endpoints include hidden honeypot fields (`_gotcha`) that silently reject automated bot spam.

---

## 9. Production Deployment Guide (Atlas, Railway, Vercel)

Follow these end-to-end instructions to deploy ChaiBean safely to production.

### A. MongoDB Atlas Configuration

1. **Cluster Creation**: Create a MongoDB Atlas cluster (M0 Free tier or dedicated cluster).
2. **Database User**:
   - Go to **Security > Database Access > Add New Database User**.
   - Select **Password** authentication.
   - Assign user privileges: `Read and write to any database` (or specific `chaibean` database).
   - Generate a strong password (minimum 24 characters).
3. **Network Access**:
   - Go to **Security > Network Access > Add IP Address**.
   - Add `0.0.0.0/0` (Allow access from anywhere) so that Railway's dynamic IP ranges can connect, or specify Railway's outbound IP ranges if using dedicated instances.
4. **Connection String**:
   - In Atlas, click **Connect > Drivers (Node.js)** and copy the connection string.
   - Format: `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/chaibean?retryWrites=true&w=majority`

> [!WARNING]
> **LEAKED CREDENTIALS NOTICE**: If `server/.env` was previously shared or stored in an unencrypted zip, treat the database password and `SESSION_SECRET` as compromised. Immediately rotate the MongoDB Atlas database user password in the Atlas console and generate a fresh `SESSION_SECRET`.

---

### B. Backend Deployment on Railway

1. Create a new **Service** on Railway and link your ChaiBean repository.
2. Set configuration:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Healthcheck Path**: `/health` (Railway probes `GET /health` to verify the Express server is up before routing traffic)
3. Configure the **Environment Variables** in Railway's dashboard:

| Variable                | Recommended Production Value       | Description                                                                                                  |
| :---------------------- | :--------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`              | `production`                       | Enables strict production guards, secure cookies, and disabled file fallbacks                                |
| `PORT`                  | `5000`                             | Port automatically assigned by Railway                                                                       |
| `MONGO_URI`             | `mongodb+srv://...`                | MongoDB Atlas cluster connection URI                                                                         |
| `SESSION_SECRET`        | _(64-character hex string)_        | Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`                    |
| `ADMIN_USERNAME`        | `admin`                            | Bootstrap owner username when no `AdminProfile` exists in MongoDB                                            |
| `ADMIN_PASSWORD_HASH`   | _(Optional initial fallback)_      | Fallback hash if DB has no hash set; can be set via `npm run set-admin-password`                             |
| `DEMO_MODE`             | `false`                            | **MUST** be `false`. The server refuses to start if `true` in production                                     |
| `ALLOWED_ORIGINS`       | `https://your-frontend.vercel.app` | Comma-separated list of permitted `https://` frontend origins (add Vercel preview URLs if previews are used) |
| `TRUST_PROXY`           | `2`                                | **Crucial**: Safe hop count (`0`–`5`, never `true`); set to `2` behind Vercel edge rewrites + Railway        |
| `ADMIN_RECOVERY_KEY`    | _(Optional, 32+ chars)_            | Dedicated secret for `/api/admin/unlock` emergency lockout recovery (separate from `SESSION_SECRET`)         |
| `CAFE_TIMEZONE`         | `Asia/Karachi`                     | Timezone for business operating hours validation                                                             |
| `CLOUDINARY_CLOUD_NAME` | _(from Cloudinary)_                | **Required in production** for persistent media uploads                                                      |
| `CLOUDINARY_API_KEY`    | _(from Cloudinary)_                | **Required in production** for Cloudinary API auth                                                           |
| `CLOUDINARY_API_SECRET` | _(from Cloudinary)_                | **Required in production** for Cloudinary signed uploads (`ALLOW_LOCAL_UPLOADS=true` is dev-only)            |

4. Deploy the service. Note your Railway service URL (e.g., `https://chaibean-production.up.railway.app`).

---

### C. Frontend Deployment on Vercel

1. **Verify Rewrites**:
   Open `client/vercel.json` and ensure `https://chaibean-production.up.railway.app` matches your real Railway backend service URL:
   ```json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://chaibean-production.up.railway.app/api/:path*"
       },
       {
         "source": "/uploads/:path*",
         "destination": "https://chaibean-production.up.railway.app/uploads/:path*"
       },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
2. In Vercel, import the repository and select:
   - **Root Directory**: `client`
   - **Important (`VITE_API_URL`)**: Leave `VITE_API_URL` **empty/unset** on Vercel so `/api/*` uses same-origin `vercel.json` rewrites. Setting it to the Railway URL makes admin requests cross-site and breaks `SameSite=Strict` session cookies (`401` after login).
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Configure the **Vercel Environment Variables**:

| Variable        | Recommended Production Value       | Description                                                                                  |
| :-------------- | :--------------------------------- | :------------------------------------------------------------------------------------------- |
| `VITE_API_URL`  | _(empty / unset)_                  | **Must be empty** when using `vercel.json` rewrites so `SameSite=Strict` cookies work        |
| `VITE_SITE_URL` | `https://your-frontend.vercel.app` | Build-time canonical domain for `og:image`, `twitter:image`, `sitemap.xml`, and `robots.txt` |

4. Click **Deploy**. Vercel will build the frontend assets and automatically proxy `/api/*` and `/uploads/*` requests to your Railway backend.

### How to Rebrand for a New Café

All brand name, contact details, and social links are centralized in `client/src/lib/cafeConfig.js` and can be overridden per client in Vercel without editing code:

- `VITE_CAFE_NAME`, `VITE_CAFE_TAGLINE`
- `VITE_CAFE_PHONE`, `VITE_CAFE_EMAIL`, `VITE_CAFE_ADDRESS`
- `VITE_CAFE_INSTAGRAM`, `VITE_CAFE_PINTEREST`, `VITE_CAFE_MAPS`
- `VITE_SITE_URL` (canonical domain for SEO/Open Graph)

### Pre-Deploy Checklist

Before deploying to Railway & Vercel, verify every item below:

1. Run `npm --prefix client run lint`, `npm --prefix client run build`, and `npm --prefix server test` locally and confirm all pass.
2. Confirm `git status` is clean and no `.env`, `certs/`, or `uploads/` files are tracked.
3. On **Railway**: `NODE_ENV=production`, `DEMO_MODE=false`, `TRUST_PROXY=2`, `ALLOWED_ORIGINS` set to your exact `https://` Vercel URL(s), `SESSION_SECRET` & `ADMIN_RECOVERY_KEY` (32+ chars each), `MONGO_URI`, and `CLOUDINARY_*` credentials set, and healthcheck path set to `/health`.
4. On **Vercel**: `VITE_API_URL` is **unset/empty** and `VITE_SITE_URL` matches your deployed domain.
5. After deploy: sign in at `/admin/login`, open **Security Settings**, and verify **Detected IP** shows your real client IP (adjust `TRUST_PROXY` if not).

---

### D. First-Run Owner Setup & Initial Login

1. **Initialize Admin Password**:
   If no password hash exists in MongoDB, run the interactive recovery script:
   ```bash
   cd server
   npm run set-admin-password
   ```

   - Enter your new password twice when prompted with hidden input.
   - The script connects to MongoDB Atlas and stores the salted bcrypt hash directly on the `AdminProfile` document.
2. **First Login**:
   - Visit `https://your-frontend.vercel.app/admin/login`.
   - Enter the configured username (e.g., `admin` or your updated DB username) and your newly set password.
   - You are securely redirected to the executive dashboard.
3. **In-Dashboard Password Changes**:
   - The cafe owner never needs to edit code or `.env` files.
   - Open the **Change Password** modal either from the key button at the bottom of the sidebar or from the Owner Profile modal.
   - Enter current password and new password (8–72 characters).
   - Once saved, the new bcrypt hash is stored in MongoDB Atlas, all current sessions are revoked, and the owner is prompted to sign in with their new credentials.

---

## 10. Common Administrative Tasks

### How to Add a New Menu Item

1. Log into the Admin Console at `/admin/login`.
2. Navigate to **Catalogue > Menu Products** in the sidebar.
3. Click the **Add New Product** button.
4. Enter the item name, category (Coffee, Chai, Cold Drinks, Snacks), price in PKR, description, and select an image or upload a custom photo.
5. Click **Create Product**. The new item is instantly pushed to MongoDB and visible on the public menu.

### How to Schedule a Promotional Discount

1. Navigate to **Marketing > Discounts** in the sidebar.
2. Click **Apply New Discount**.
3. Select the menu item, enter the discount percentage (1% to 90%), and select the campaign start and end dates.
4. Add campaign notes (e.g. _"Winter Special"_) and click **Apply Discount**.
5. The public menu will automatically display the discount badge, crossed-out original price, and calculate the promotional total at checkout.

### How to Process an Order

1. On the **Operations > Orders** page, view active orders in real time.
2. When a pending order arrives, click **Confirm** to send it to the kitchen/barista.
3. Optional: Click **Message** to send an SMS notification to the customer's phone confirming the ticket.
4. When the order is served, click **Complete** to close the ticket and record the revenue in audited sales analytics.

---

## 10. Troubleshooting Guide

| Symptom                                                                           | Root Cause                                                                               | Solution                                                                                                                                                 |
| :-------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FATAL CONFIGURATION ERROR: SESSION_SECRET is missing or too short.`              | `server/.env` does not have `SESSION_SECRET` defined with at least 32 characters.        | Generate a 32+ character random secret using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste it into `server/.env`. |
| `CORS origin 'http://...' is not permitted.`                                      | The client origin is not included in `ALLOWED_ORIGINS`.                                  | Add your client origin to the comma-separated `ALLOWED_ORIGINS` variable in `server/.env`.                                                               |
| `Too many login attempts from this IP.`                                           | More than 10 failed login attempts were recorded within the 15-minute rate limit window. | Wait 15 minutes for the window to reset, or restart the server in local development.                                                                     |
| Admin endpoints return `503 Service Unavailable`.                                 | MongoDB connection is offline and `DEMO_MODE=true` is not set.                           | Start your MongoDB service or configure a valid `MONGO_URI`. For offline development, set `DEMO_MODE=true` in `server/.env`.                             |
| Avatar upload fails with `Please choose a valid photo file (PNG, JPEG, or WebP)`. | File is an SVG or carries invalid binary magic bytes.                                    | Upload a genuine PNG, JPEG, or WebP photo smaller than 2MB.                                                                                              |
| Vite reports `Rollup failed to resolve import`.                                   | A missing dependency or stale module cache in `client/node_modules`.                     | Run `cd client && npm install` and retry `npm run build`.                                                                                                |

---

## 11. Codebase Structure Tree

```
chaibean/
├── client/                               # Frontend Application (React 19, Vite, Tailwind CSS 4)
│   ├── public/                           # Static assets, logos, and favicon
│   │   ├── chaibean-logo.svg             # Vector brand emblem
│   │   ├── favicon.svg                   # Browser favicon
│   │   ├── booking-bg.jpg                # Reservation backdrop photo
│   │   └── images/                       # Dashboard media
│   ├── src/
│   │   ├── admin/                        # Administrative Operations Desk
│   │   │   ├── AdminShell.jsx            # Grouped sidebar, header, Ctrl+K search, session monitor
│   │   │   ├── BookingsPage.jsx          # Table reservation management and floor status
│   │   │   ├── CoffeeBeansCanvas.jsx     # Floating bean background animation
│   │   │   ├── CustomersPage.jsx         # Patron directory and spend metrics
│   │   │   ├── DashboardPage.jsx         # Real-time overview, KPI cards, live order stream
│   │   │   ├── DiscountsPage.jsx         # Promotional campaign management
│   │   │   ├── LoginPage.jsx             # Hardened admin authentication screen
│   │   │   ├── LogsPage.jsx              # Security and audit log stream
│   │   │   ├── OrdersPage.jsx            # Order queue and customer SMS messaging
│   │   │   ├── OwnerProfileModal.jsx     # Profile photo uploader & identity modal
│   │   │   ├── ProductsPage.jsx          # Menu catalog curation desk
│   │   │   ├── ReportsPage.jsx           # Quality assurance & customer feedback tickets
│   │   │   ├── ReturnsPage.jsx           # Order returns & refund audit ledger
│   │   │   ├── SalesPage.jsx             # Financial reporting & SVG trend analytics
│   │   │   ├── SecuritySettingsPage.jsx  # Account credentials, username & password management
│   │   │   ├── SmokeSteamCanvas.jsx      # Multi-lobed particle steam animation
│   │   │   ├── api.js                    # Admin API client with session management
│   │   │   └── theme.js                  # Theme synchronizer & light/dark manager
│   │   ├── components/                   # Shared UI Components & Shell Elements
│   │   │   ├── ui/                       # Design System Reusable Component Suite
│   │   │   │   ├── Badge.jsx             # Semantic status badge pill
│   │   │   │   ├── Button.jsx            # Primary, secondary, outline, and danger buttons
│   │   │   │   ├── Card.jsx              # Framed glassmorphic container
│   │   │   │   ├── ConfirmDialog.jsx     # Modal confirmation dialog for destructive actions
│   │   │   │   ├── EmptyState.jsx        # Clean zero-data illustration container
│   │   │   │   ├── Input.jsx             # Accessible labeled input with error states
│   │   │   │   ├── Modal.jsx             # Backdrop-blurred accessible modal dialog
│   │   │   │   ├── Select.jsx            # Accessible dropdown selector
│   │   │   │   ├── Skeleton.jsx          # Shimmer loading placeholder component
│   │   │   │   ├── Table.jsx             # Responsive data table wrapper
│   │   │   │   └── Toast.jsx             # Toast notification banner container
│   │   │   ├── ErrorBoundary.jsx         # Global React component error boundary
│   │   │   ├── Footer.jsx                # Responsive public footer with social & hours
│   │   │   ├── Navbar.jsx                # Sticky navigation header with theme toggle
│   │   │   ├── SectionTitle.jsx          # Typography header component
│   │   │   └── TimePicker.jsx            # Accessible café slot picker
│   │   ├── lib/                          # Utility libraries
│   │   │   ├── bookingValidation.js      # Booking rules and opening hours validator
│   │   │   ├── cafeConfig.js             # Centralized café contact, address, and hours info
│   │   │   ├── exportCsv.js              # RFC 4180 UTF-8 BOM CSV export generator
│   │   │   └── toast.js                  # Global toast event emitter
│   │   ├── pages/                        # Public Customer Storefront Pages
│   │   │   ├── About.jsx                 # Roastery heritage and philosophy
│   │   │   ├── Booking.jsx               # Table reservation concierge page
│   │   │   ├── Home.jsx                  # Main storefront, hero drink showcase, rituals
│   │   │   ├── Menu.jsx                  # Complete menu offerings page
│   │   │   ├── NotFound.jsx              # Branded 404 error page
│   │   │   ├── Report.jsx                # Customer feedback submission page
│   │   │   └── TrackOrder.jsx            # Public order progress tracking page
│   │   ├── App.jsx                       # Root React router and layout definitions
│   │   ├── main.jsx                      # Vite entry point
│   │   └── index.css                     # Tailwind CSS 4 theme tokens and styles
│   ├── package.json
│   └── vite.config.js                    # Vite configuration with chunk splitting
│
└── server/                               # Backend Application (Node.js & Express 5)
    ├── data/
    │   └── defaultMenu.js                # Default seed catalog data
    ├── middleware/
    │   └── requireAdmin.js               # Cryptographic session verification & lockout
    ├── models/                           # Mongoose Schemas & MongoDB Models
    │   ├── AdminProfile.js               # Owner profile schema
    │   ├── Booking.js                    # Table reservation schema
    │   ├── Discount.js                   # Promotional discount schema
    │   ├── MenuItem.js                   # Menu catalog item schema
    │   ├── Order.js                      # Customer order schema
    │   ├── Report.js                     # Customer feedback ticket schema
    │   └── RevokedToken.js               # Blacklisted token schema with TTL index
    ├── routes/                           # Express Route Handlers
    │   ├── adminAuth.js                  # Admin authentication, profile, and logout
    │   ├── adminBookings.js              # Admin reservation endpoints
    │   ├── adminCustomers.js             # Admin customer patronage endpoints
    │   ├── adminDiscounts.js             # Admin discount promotion endpoints
    │   ├── adminMenu.js                  # Admin menu curation endpoints
    │   ├── adminOrders.js                # Admin order queue & messaging endpoints
    │   ├── adminReports.js               # Admin feedback resolution endpoints
    │   ├── adminReturns.js               # Admin return & refund endpoints
    │   ├── adminSales.js                 # Admin sales analytics endpoints
    │   ├── bookingRoutes.js              # Public table reservation routes
    │   └── menuRoutes.js                 # Public menu catalog routes with cache headers
    ├── services/                         # Business Logic & Data Services
    │   ├── auditLogger.js                # Tamper-resistant security audit log manager
    │   ├── cafeData.js                   # Core data service with in-memory caching
    │   └── profileService.js             # Owner profile and magic-byte avatar processor
    ├── utils/
    │   └── sanitize.js                   # Input validation, sanitizers, and state machine
    ├── uploads/                          # Validated binary avatar image storage
    ├── __tests__/
    │   └── api.test.mjs                  # Automated security, auth, and logic test suite
    ├── .env.example                      # Safe placeholder environment template
    ├── index.js                          # Express application entry point
    ├── package.json
    └── seed.js                           # MongoDB database seeder script
```

---

## 12. License & Ownership

Copyright © 2026 ChaiBean Artisan Roastery & Café. All rights reserved.
Developed for professional café operations, specialty coffee distribution, and artisan dining management.
