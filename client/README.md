# ChaiBean — Artisan Café & Roastery Management Suite

A full-stack luxury café and roastery management platform engineered with React 19, Vite, Tailwind CSS, Express, Node.js, and MongoDB.

---

## 1. Project Overview & Architecture

ChaiBean combines an immersive public-facing customer experience (artisan menu, table booking concierge, craft brewing rituals, customer feedback) with a high-performance **Admin Management Desk & Live Operations Console**.

```
chaibean/
├── client/                      # React 19 + Vite + Tailwind CSS Frontend
│   ├── public/
│   │   ├── chaibean-logo.svg    # Authentic ChaiBean brand emblem
│   │   ├── images/
│   │   │   └── dashboard-bg.jpg # High-resolution roastery backdrop
│   │   └── booking-bg.jpg
│   ├── src/
│   │   ├── admin/               # Administrative Console & Suite
│   │   │   ├── AdminShell.jsx   # Responsive header, redesigned sidebar, session countdown & navigation
│   │   │   ├── CoffeeBeansCanvas.jsx # Medium-sized natural coffee bean floating physics canvas
│   │   │   ├── SmokeSteamCanvas.jsx  # Multi-lobed rising coffee & tea steam particle canvas
│   │   │   ├── CustomersPage.jsx # Patron directory and order volume tracking
│   │   │   ├── DashboardPage.jsx # Redesigned executive Overview, KPI metrics & live order stream
│   │   │   ├── DiscountsPage.jsx # Promotional campaign & voucher management
│   │   │   ├── LoginPage.jsx    # Glassmorphism login with clickable logo, smoke, beans & session alerts
│   │   │   ├── LogsPage.jsx     # Security telemetry and audit event logs
│   │   │   ├── OrdersPage.jsx   # Real-time counter and table order workflow
│   │   │   ├── OwnerProfileModal.jsx # Profile picture uploader & identity modal
│   │   │   ├── ProductsPage.jsx # Redesigned artisan drink & snack catalog management
│   │   │   ├── ReportsPage.jsx  # Customer feedback & complaint resolution
│   │   │   ├── ReturnsPage.jsx  # Order returns & cancellation refunds
│   │   │   ├── SalesPage.jsx    # Redesigned 5-KPI sales cards and interactive SVG revenue trend chart
│   │   │   ├── api.js           # Administrative API client with session management
│   │   │   └── theme.js         # Shared theme synchronisation & fresh-reload Light Mode manager
│   │   ├── components/          # Shared customer-facing components
│   │   └── pages/               # Customer portal pages (Home, Menu, Booking, About)
│   └── vite.config.js
└── server/                      # Node.js + Express 5 Backend
    ├── data/
    │   ├── defaultMenu.js       # Curated roastery products seed
    │   └── ownerProfile.json    # Resilient persistent storage for owner profile & photo
    ├── middleware/
    │   └── requireAdmin.js      # Cryptographic 30-min token validation, rate-limiting & IP security
    ├── models/
    │   ├── AdminProfile.js      # Owner profile & avatar MongoDB schema
    │   ├── Booking.js           # Reservation schema
    │   ├── Discount.js          # Promo code schema
    │   ├── MenuItem.js          # Product catalog schema
    │   ├── Order.js             # Customer orders schema
    │   └── Report.js            # Customer feedback schema
    ├── routes/
    │   ├── adminAuth.js         # 30-min session auth, verification, profile & telemetry endpoints
    │   ├── adminBookings.js     # Table reservation desk endpoints
    │   ├── adminCustomers.js    # Customer patronage endpoints
    │   ├── adminDiscounts.js    # Discount promotion endpoints
    │   ├── adminMenu.js         # Product management endpoints
    │   ├── adminOrders.js       # Live order queue endpoints
    │   ├── adminReports.js      # Quality report endpoints
    │   ├── adminReturns.js      # Return & refund endpoints
    │   └── adminSales.js        # Sales revenue telemetry endpoints
    ├── services/
    │   ├── auditLogger.js       # Tamper-resistant audit and security logger
    │   ├── cafeData.js          # Resilient data service with MongoDB/in-memory fallback
    │   └── profileService.js    # Owner profile persistence & avatar validation service
    ├── .env                     # Server environment configuration
    └── index.js                 # Express server bootstrap
```

---

## 2. Admin Authentication & 30-Minute Session Architecture

### Credentials Configuration
- **Admin Username**: Set securely in backend configuration via `ADMIN_USERNAME=Talha` in `server/.env`. Case-insensitive match (`Talha`, `talha`, `talha@chaibean.com`).
- **Admin Password**: Set securely via `npm run set-admin-password` or `ADMIN_PASSWORD_HASH` (bcrypt hash) in `server/.env`.
- **Zero Frontend Hardcoding**: Credentials are never exposed or hardcoded in client source code.

### 30-Minute Automatic Session Timeout
1. **Server-Side Enforcement**:
   - `server/middleware/requireAdmin.js` defines `SESSION_DURATION_MINUTES = 30` (1,800,000 ms).
   - HMAC-SHA256 signed JWT tokens explicitly embed `exp: now + 30 * 60 * 1000`, `expiresInMinutes: 30`, and `expiresAt` timestamp.
   - Any request with `payload.exp < Date.now()` is immediately rejected with HTTP `401 Unauthorized` and `{ code: "AUTH_EXPIRED", expired: true }`.
   - Refreshing the browser page does **not** reset the server-side session expiration because the cryptographic expiration is stamped into the token signature.
2. **Client-Side Live Countdown & Graceful Redirect**:
   - `AdminShell.jsx` monitors the token expiration timestamp via an active interval.
   - When the session expires or the server returns an expired status, the client clears local session storage, revokes cached credentials, and cleanly redirects to `/admin/login?reason=timeout`.
   - `LoginPage.jsx` displays a prominent warm-amber notification banner informing the admin: *"Your admin session expired after 30 minutes. Please sign in again."*
3. **4-Attempt Brute-Force Lockout**: Consecutive failed authentication attempts trigger a 15-minute lockout per IP and per account, with a live countdown timer.
4. **Server-Side Revocation**: Clicking "Sign Out" blacklists the token signature server-side, preventing token reuse.

---

## 3. Shared Theme Synchronisation System (`theme.js`)

A dedicated theme orchestrator (`client/src/admin/theme.js`) coordinates consistent styling across both the Admin Login page and the Management Dashboard:

- **Light Mode by Default**:
  - Whenever the Login page is initially opened or hard-reloaded (`performance.navigation.type === reload`), it automatically defaults to **Light Mode**.
- **Active Session Synchronization**:
  - If the admin switches to **Dark Mode** on the Login page and signs in, the Dashboard immediately launches in **Dark Mode**.
  - If the admin chooses **Light Mode** on the Login page and signs in, the Dashboard launches in **Light Mode**.
  - Changing the theme anywhere in the Dashboard updates `localStorage.admin_theme`, so returning to the Login page during the active session maintains the selected theme.
- **Dom Class Management**:
  - `applyThemeToDom(theme)` ensures `<html class="dark">` is updated instantaneously without flicker or visual lag.

---

## 4. Visual Enhancements & Background Animations

### Crystal-Clear Background Visibility
- Previously obscured by heavy opacity overlays and blurs, the roastery backdrop (`/images/dashboard-bg.jpg`) is now clearly visible across both interfaces:
  - **Light Mode**: `brightness(0.98)` with a gentle artisan amber/cream overlay (`rgba(253, 250, 246, 0.45)`).
  - **Dark Mode**: `brightness(0.82)` with a rich espresso overlay (`rgba(13, 9, 6, 0.62)`).

### Balanced Medium Coffee Beans (`CoffeeBeansCanvas.jsx`)
- Floating beans are rendered at a visually balanced **medium size** (`baseSize: 22.5px - 25px`).
- Beans start well-proportioned upon initial open, and smoothly expand by ~16% (`scale: 1.0 -> 1.16`) once the page is fully mounted.
- Natural multi-layered floating movement with varying depths (`depth: 0.88 - 1.05`), gentle rotational drift, and authentic center crease geometry.

### Rising Coffee & Tea Steam Animation (`SmokeSteamCanvas.jsx`)
- Delicate, semi-transparent steam particles rising softly from the lower screen.
- Gradually fades in upon page open over 2 seconds (`fadeInDuration = 2000`) for a soft atmospheric effect.
- Multi-lobed radial gradient puffs with trigonometric horizontal sway mimicking natural hot beverage steam.
- Lightweight and hardware-accelerated (`requestAnimationFrame`) with zero interference with form inputs.

### Clickable ChaiBean Logo Navigation
- The logo emblem on the Admin Login page is wrapped in an accessible `<Link to="/" title="Visit ChaiBean Public Website">` with subtle scale hover effects, allowing admins to navigate back to the public-facing storefront instantly.

---

## 5. Refined Dark Mode Color System

Excessive yellow and oversaturated golden tones (`#d4a24a` overuse) have been replaced with an executive café aesthetic:

| Element | Old Palette | Refined Dark Palette |
|---|---|---|
| **Base Canvas** | `#1a1612` (yellowish tint) | `#0d0906` / `#130e0a` (Deep Roasted Espresso) |
| **Card Surfaces** | `#241e17` / `#2e251b` | `#1a130e` / `#221a14` (Dark Roast Cocoa) |
| **Accent / Focus** | Bright Golden Yellow | `#c4956a` / `#b88655` (Artisan Warm Bronze & Terracotta) |
| **Borders** | Yellowish brown borders | `#2e2219` / `#3d2f23` (Refined Mocha Border) |
| **Primary Typography** | Golden / Yellow white | `#f5f0e8` (Artisan Warm Ivory) |
| **Muted Text** | Dull yellow grey | `#a89a8a` / `#c4b5a4` (Soft Cashmere Stone) |

---

## 6. Complete Overview & Management Redesign

### Restructured Overview Section (`DashboardPage.jsx`)
- **No Text/Icon Overlaps**: Separated the stat labels, metric values, and comparison badges from the icon container (`flex h-11 w-11 shrink-0`), completely fixing previous overlapping issues on cards such as "This Month".
- **Primary KPI Grid**:
  - Net Revenue & Sales
  - Active Orders & Prep Queue
  - Table Reservations & Guest Bookings
  - Registered Patrons & Customer Volume
- **Secondary Operations Strip**: Average Ticket Size, Order Completion Rate, Customer Satisfaction Score, and Low Stock Alerts.
- **Live Counter & Floor Orders Pipeline**: Real-time table with quick-action statuses ("Confirm", "Complete", "Reject").
- **Security Audit Telemetry**: Live stream of authentic security/admin events.

### Redesigned Sales Cards & Visual Charts (`SalesPage.jsx`)
- **5 Professional KPI Cards**:
  1. *Lifetime Gross Revenue* (Total all-time receipts)
  2. *Year-to-Date Revenue* (Current year earnings)
  3. *This Month's Revenue* (Current month receipts with MoM delta)
  4. *This Week's Velocity* (7-day trailing total)
  5. *Today's Register* (Today's live register tally)
- **Interactive SVG Sales & Income Chart**:
  - Period toggle between **Monthly Sales Revenue ($)** and **Order Volume (Qty)**.
  - Interactive data points with hover tooltips displaying exact amounts.
  - 100% genuine MongoDB calculations; zero static dummy data.

### Premium Product Cards (`ProductsPage.jsx`)
- **Visual Design**: 16:10 aspect ratio image containers, smooth image zoom on card hover, rounded badges for drink categories, floating price pill, and quick availability toggle button.
- **Real Database Integration**: Real MongoDB items (`/api/admin/menu`), live price updates, image uploads (Base64/URL), and instant public storefront reflection.

### Redesigned Sidebar (`AdminShell.jsx`)
- Structured into clear operational sections:
  - **Core Operations**: Overview, Live Orders, Products, Sales Analytics.
  - **Service & Marketing**: Table Bookings, Customers, Promo Discounts, Customer Feedback, Returns & Refunds, Audit Logs.
- Uniform 18px icons, refined active states with left bronze border indicator, and an owner profile badge with quick-camera edit trigger at the footer.

---

## 7. Environment Variables & Setup Instructions

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or pnpm

### Environment Configuration (`server/.env`)
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.d1ofdhc.mongodb.net/chaibean
ADMIN_USERNAME=Talha
ADMIN_PASSWORD_HASH=$2a$10$YourSecureBcryptHashHere...
```

### Installation & Run

1. **Install Server & Client Dependencies**:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```

2. **Start Backend Server**:
   ```bash
   cd server && npm start
   # Server runs on http://localhost:5000
   ```

3. **Start Frontend Development Server**:
   ```bash
   cd client && npm run dev
   # Vite dev server runs on http://localhost:5173
   ```

4. **Build for Production**:
   ```bash
   cd client && npm run build
   ```

---

## 8. Quality Assurance & Verification

- **Linting & Type Safety**: Tested with 0 errors across all client components.
- **Production Build**: Vite production build completes in <2.0s with zero bundling warnings.
- **Security Verification**: Tested 30-minute session expiration, cryptographic token validation, automatic client-side countdown redirect, and 4-attempt rate limiting.
- **Database Integrity**: All statistics, charts, products, and customer records dynamically compute against live MongoDB Atlas collections.
