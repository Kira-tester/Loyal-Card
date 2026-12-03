# AAA Galaxy — Admin Panel Implementation & Exact Light UI Specification

**Document type:** Build specification for a VS Code coding assistant  
**Project:** AAA Galaxy e-commerce website  
**Design selection:** Complete admin panel · Premium light UI · Advanced features  
**Primary instruction:** Implement this specification in the existing repository. The existing `PRD.md` is the source of truth for product behavior, roles, architecture, loyalty rules, and security.

---

## 0. Instructions to the coding assistant

You are working inside the existing AAA Galaxy website repository. Build the complete administrator panel described in this document.

### Mandatory workflow

1. Inspect the entire repository before editing. Read `PRD.md`, all existing HTML/CSS/JavaScript files, `js/config.js`, and all Supabase SQL/schema files.
2. Identify the current page structure, naming conventions, database schema, authentication flow, and existing visual styles.
3. Preserve all working customer-facing pages and behavior. Do not rebuild or break the Home, Products, Search, Loyalty Card, Order History, or Account pages.
4. Reuse the existing Supabase client and Firebase authentication setup where possible. Do not create duplicate clients or competing authentication flows.
5. Implement the admin panel in the project's existing plain HTML, CSS, and JavaScript approach. The PRD specifies no build step. Do not introduce React, Next.js, TypeScript, or a bundler.
6. If the current schema does not contain a field or table needed by a feature, first inspect the complete schema and then create a safe, documented SQL migration. Do not silently assume columns exist.
7. Apply the exact light design tokens and component rules in this document. Do not create a dark theme or use a dark sidebar.
8. Build working features, not static mockups. All tables, filters, forms, buttons, status changes, uploads, and settings must connect to the real backend where the schema supports them.
9. Do not invent business data. Empty states should be shown when there is no data.
10. After implementation, test the admin and customer access boundaries and report any setup steps that require the project owner's action.

### Completion standard

The task is complete only when:
- The admin can sign in using the existing Firebase authentication.
- Only the UID registered in the `admins` table can use administrator operations.
- Admin pages and controls work on desktop, tablet, and mobile.
- Product, image, order, customer, loyalty, settings, and activity views use real Supabase data where supported.
- RLS and Storage policies enforce authorization server-side.
- No service-role key or other secret is exposed in frontend files.
- The existing customer website still works.

---

## 1. Source-of-truth project requirements

AAA Galaxy sells resin products and kundan accessories.

### User roles

| Role | Allowed behavior |
|---|---|
| Visitor | Browse active products and search |
| Customer | Sign in with Firebase Phone OTP, place orders, view own order history and loyalty card |
| Admin | Manage products, images, order status, and loyalty settings |

There is one authorized admin account, identified by the Firebase UID recorded in the Supabase `admins` table.

### Required existing technology

| Area | Technology |
|---|---|
| Frontend | Plain HTML, CSS, JavaScript; no build step |
| Authentication | Firebase Authentication with phone OTP |
| Database | Supabase PostgreSQL |
| Image storage | Supabase Storage |
| Auth bridge | Supabase Third-Party Auth receives Firebase ID tokens |
| Hosting | Vercel |
| Charts | Chart.js may be used for dashboard charts |

Do not replace this stack.

### Existing site pages that must remain

- Home
- Products/menu
- Search
- Loyalty card
- Order history
- Account
- Admin dashboard

### Loyalty rules that must be preserved

- Every placed order is stamped once.
- Cancelling an order removes one stamp.
- The default card target is 10 stamps.
- When a card is full, the reward is available.
- Stamp changes are enforced by database triggers, not browser JavaScript.

### Security requirements from the PRD

- Enable RLS on every data table.
- Customers may only read and create their own data.
- Only the UID recorded in `admins` may edit products, order status, settings, and images.
- Admin pages and customer data must never rely on browser-only authorization.
- Local environment files and secret keys must never be committed.
- Never expose the Supabase service-role key. Only public Firebase configuration and the Supabase anon key belong in frontend code.

---

# 2. Exact visual direction — Premium Light UI

The admin panel must look like a polished, premium e-commerce operations dashboard. It should feel bright, calm, professional, spacious, and carefully crafted—not like a generic bootstrap template.

**Important:** This is a light-only admin panel. Use a white or very pale lavender canvas, a white sidebar, pale neutral surfaces, dark readable text, and controlled violet accents. Do not use a black/dark sidebar, dark cards, neon glow, or a dark dashboard background.

## 2.1 Design character

- Premium SaaS dashboard quality.
- Clean editorial hierarchy and generous whitespace.
- White surfaces with subtle cool-grey/lavender borders.
- Deep charcoal typography for strong readability.
- Violet used for primary actions, selected navigation, links, and key chart series.
- Soft green, amber, blue, and red reserved for status and feedback.
- Rounded but not excessively pill-shaped components.
- Very subtle shadows; avoid heavy elevation and glassmorphism.
- Smooth, restrained transitions (150–220ms).
- Clear focus states and accessible contrast.

## 2.2 Exact design tokens

Create a central CSS token section in the admin stylesheet. Use these values consistently.

```css
:root {
  /* Page and surfaces */
  --admin-bg: #F7F7FB;
  --admin-surface: #FFFFFF;
  --admin-surface-soft: #FBFAFE;
  --admin-surface-muted: #F2F1F7;
  --admin-sidebar-bg: #FFFFFF;
  --admin-header-bg: rgba(255, 255, 255, 0.92);

  /* Text */
  --admin-text: #201B2B;
  --admin-text-secondary: #6F6A7B;
  --admin-text-muted: #9691A1;
  --admin-text-inverse: #FFFFFF;

  /* Brand */
  --admin-primary: #7651D5;
  --admin-primary-hover: #6540C4;
  --admin-primary-pressed: #5633B2;
  --admin-primary-soft: #F0EBFF;
  --admin-primary-soft-hover: #E8E0FF;
  --admin-primary-border: #D9CEFF;

  /* Borders and shadows */
  --admin-border: #EAE8F0;
  --admin-border-strong: #DCD8E7;
  --admin-shadow-sm: 0 1px 2px rgba(31, 24, 48, 0.04);
  --admin-shadow-card: 0 4px 16px rgba(31, 24, 48, 0.045);
  --admin-shadow-popover: 0 12px 32px rgba(31, 24, 48, 0.12);

  /* Status */
  --admin-success: #16845B;
  --admin-success-bg: #EAF7F0;
  --admin-warning: #A96512;
  --admin-warning-bg: #FFF4E2;
  --admin-danger: #C4434D;
  --admin-danger-bg: #FDEEEF;
  --admin-info: #356BC4;
  --admin-info-bg: #EDF4FF;

  /* Geometry */
  --admin-radius-sm: 8px;
  --admin-radius-md: 12px;
  --admin-radius-lg: 16px;
  --admin-radius-xl: 20px;
  --admin-sidebar-width: 252px;
  --admin-topbar-height: 72px;

  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;

  /* Motion */
  --admin-ease: cubic-bezier(.2, .7, .2, 1);
  --admin-transition: 180ms var(--admin-ease);
}
```

Do not randomly introduce extra purples or gradients. If a new color is needed, derive it from these tokens or document why it is necessary.

## 2.3 Typography

Use `Inter` if the project already loads it or can load it reliably; otherwise use a system sans-serif stack.

```css
font-family: Inter, ui-sans-serif, system-ui, -apple-system,
  BlinkMacSystemFont, "Segoe UI", sans-serif;
```

Typography scale:
- Page title: 28px, weight 700, line-height 1.2.
- Section title: 18px, weight 650 or 700.
- Card metric: 28–32px, weight 700.
- Body: 14px, weight 400–500, line-height 1.5.
- Table header: 12px, weight 600, uppercase or sentence case; muted.
- Helper text: 12–13px, muted.
- Button: 13–14px, weight 600.

Avoid using tiny text for important information.

## 2.4 Layout dimensions

### Desktop (≥ 1200px)
- Fixed left sidebar: 252px wide.
- Top bar: 72px high.
- Main content max width: 1480px.
- Main content padding: 32px.
- Main content background: `--admin-bg`.
- Sidebar and top bar remain white.
- Main content scrolls independently if the existing architecture allows it cleanly.

### Tablet (768px–1199px)
- Sidebar collapses to an icon rail around 76px, or becomes a drawer if that is more usable in the current implementation.
- Main content padding: 24px.
- Tables may scroll horizontally without breaking the page.

### Mobile (< 768px)
- Sidebar becomes a slide-in drawer with an accessible menu button.
- Top bar remains compact.
- Main content padding: 16px.
- KPI cards use a 2-column grid where space permits; one column on very narrow screens.
- Data tables use horizontal scrolling or purpose-built stacked rows.
- Forms become one column.
- No horizontal page overflow.

## 2.5 Exact shell appearance

### Sidebar
- White background.
- Right border: 1px solid `--admin-border`.
- Brand block at top: AAA Galaxy wordmark and a small violet brand mark.
- Small muted group labels: `OVERVIEW`, `STORE MANAGEMENT`, `CONFIGURATION`.
- Navigation row height around 42px; 10–12px radius.
- Default item: charcoal icon and muted text.
- Hover item: pale lavender background.
- Active item: `--admin-primary-soft` background, violet icon/text, semibold label, and a narrow violet indicator at the left.
- Bottom section: admin avatar, `Administrator`, `Store Owner`, and sign-out action.

### Top bar
- White background with subtle bottom border.
- Left: current page title or breadcrumb.
- Right: notification button (only if notifications are implemented), admin avatar/menu.
- Optional search field only if it performs real search.
- Do not show fake notification counts or fake admin details.

### Main page
- Pale background `#F7F7FB`.
- Each page starts with a title and concise description.
- Page actions align to the right on desktop and wrap on mobile.
- Cards use white surfaces, 1px border, 16px radius, and subtle shadow.
- Use consistent 24px vertical spacing between major sections.

## 2.6 Components

### Buttons
- Primary: violet fill, white text, 10px radius; hover darkens slightly.
- Secondary: white fill, grey border, charcoal text.
- Tertiary: transparent, violet text.
- Danger: pale red fill or outlined red; require confirmation for destructive actions.
- Disabled: visibly disabled, no hover animation.
- Minimum touch target: 40px height; mobile controls ideally 44px.

### Inputs
- White background, 1px `--admin-border-strong`, 10px radius.
- Height 42–44px.
- Focus: violet border plus a soft 3px focus ring.
- Labels above controls, 13px semibold.
- Helper/error text below.
- Never rely on placeholder text as the only label.

### Cards
- White surface, 1px border, 16px radius, 20–24px padding.
- Avoid gradients and heavy shadows.
- Keep card content aligned and consistent.

### Tables
- White card container.
- Header row with pale neutral background or white with bottom border.
- Row height around 60–68px.
- Product thumbnails around 40–48px square.
- Hover row background: `#FBFAFE`.
- Clear empty, loading, and error states.
- Use pagination for large datasets.
- Make mobile behavior intentional.

### Status badges
- Pending: amber text on amber background.
- Confirmed: blue text on blue background.
- Processing: violet text on violet-tinted background.
- Shipped/Ready: blue or violet-tinted background according to the actual order workflow.
- Completed: green text on green background.
- Cancelled: red text on red background.
- Use text labels, not color alone.

### Modals and drawers
- White surface, 16–20px radius, restrained shadow.
- Clear title, close control, content, and footer actions.
- Trap keyboard focus while open, close on Escape, and restore focus when closed.
- Confirm destructive actions explicitly.

### Feedback
- Toasts for success/failure.
- Inline field validation.
- Skeleton loaders for data loading.
- Empty states with a short explanation and a relevant action.
- Never show a success toast before the database operation succeeds.

## 2.7 Icons and imagery

- Use one consistent line-icon library if already present; otherwise use simple inline SVG icons.
- Do not mix emoji with interface icons.
- Product thumbnails should use actual Supabase Storage images.
- Use `object-fit: cover` for product thumbnails.
- Show a neutral placeholder when a product has no image.
- Do not use random stock images as if they were actual store products.

---

# 3. Admin navigation and pages

Use this sidebar structure:

### OVERVIEW
1. Dashboard

### STORE MANAGEMENT
2. Products
3. Orders
4. Customers
5. Loyalty & Rewards
6. Media Library

### CONFIGURATION
7. Website Settings
8. Activity Log
9. Security (only show useful, real security information; do not imply browser-side security controls can replace RLS)

The sidebar should show the active page. Each navigation item must open a real page/view. Do not create dead links.

Suggested routes/file organization (adapt to the existing repository rather than forcing this exact layout):

```text
admin/
  index.html
  products.html
  orders.html
  customers.html
  loyalty.html
  media.html
  settings.html
  activity.html
  css/
    admin.css
  js/
    admin-auth.js
    admin-layout.js
    dashboard.js
    products.js
    orders.js
    customers.js
    loyalty.js
    media.js
    settings.js
    activity.js
```

If the existing project uses a single-page approach or a different folder layout, follow the existing convention.

---

# 4. Feature specifications

## 4.1 Admin authentication and route protection

### Required behavior
- Use the existing Firebase Authentication session.
- Do not create a separate password-only admin login if the project already uses Firebase Phone OTP.
- On admin page load, check whether a Firebase user is signed in.
- If not signed in, redirect to the existing sign-in flow or show a clear access-required page.
- Obtain a fresh Firebase ID token.
- Pass the Firebase ID token through the already configured Supabase Third-Party Auth flow.
- Verify admin access against the `admins` table using the authenticated identity.
- If the UID is not registered as an admin, deny access and do not render protected data.
- Re-check authorization on page refresh and when auth state changes.
- Provide a sign-out action.
- Do not treat a locally stored `isAdmin` flag as proof of authorization.

### Security implementation
- Admin CRUD must be protected by RLS policies using the authenticated Firebase identity as configured in Supabase Third-Party Auth.
- Validate the exact JWT claim mapping used by the project's Supabase integration before writing policies. Do not guess the claim path.
- The `admins` table must not be publicly readable or writable.
- Only a trusted project-owner setup process should add the first admin UID.
- Never allow a user to grant themselves admin access from the browser.

### Unauthorized state
Display a clean light-themed access-denied page:
- Heading: `Access restricted`
- Message: `This account does not have administrator permission.`
- Action: `Return to website`
- Optional action: `Sign out`

## 4.2 Dashboard

### Header
- Title: `Dashboard`
- Subtitle: `Here’s an overview of your store.`
- Date range control: Today, Last 7 days, Last 30 days, This year, Custom (only implement custom if date filtering is supported).

### KPI cards
Show real database values:
1. Total Products
2. Total Orders
3. Total Customers
4. Pending Orders

Optional additional KPIs if reliable data is available:
- Completed orders
- Gross order value / sales total
- Active loyalty rewards

Do not invent values or use hard-coded demo numbers.

### Charts and panels
- Orders over time: line or bar chart, based on actual order timestamps.
- Order status distribution: doughnut chart or compact status breakdown.
- Recent orders: latest 5–10 orders with order identifier, customer display name (only if available and permitted), date, total, status.
- Top products: only if order line-item data exists and can be aggregated correctly.
- Quick actions: Add Product, View Orders, Manage Loyalty.

### Dashboard states
- Loading skeletons.
- Empty state for a new store.
- Error message with retry action if a query fails.
- Date filter must change the displayed data, not just its label.

## 4.3 Product management

### Product list
Display:
- Product image
- Product name
- Category
- Price
- Discount price (if schema supports it)
- Availability/active state
- Featured state (if supported)
- Last updated (if available)
- Actions

### Controls
- Search by product name.
- Filter by category.
- Filter active/inactive.
- Sort by name, price, or newest where data supports it.
- Pagination.
- Add Product button.

### Add/edit product form
Include only fields supported by the current schema, with a migration if an essential field is genuinely missing:
- Product name (required)
- Description
- Category
- Price (required; validate non-negative numeric value)
- Discount price (optional; must not exceed regular price)
- Product image(s), if supported by schema
- Active/inactive state
- Featured state, if supported
- Stock quantity only if inventory is part of the existing product model; do not invent stock behavior if it is not in the PRD.

### Product behavior
- Validate fields before submission.
- Upload images to the existing `product-images` bucket.
- Store the returned storage path/URL in the database according to the existing schema.
- Show upload progress and clear errors.
- Allow image preview before saving.
- Confirm before delete.
- Prefer archive/deactivate over permanent deletion when products are referenced by orders.
- Preserve historical order details; do not delete referenced product data in a way that corrupts order history.
- Refresh the product list after successful mutations.

### Categories
The PRD identifies these business types, but does not define a fixed category taxonomy. Start with editable category values only if the current schema supports them. Suggested initial categories:
- Resin Art
- Kundan Jewellery
- Kundan Accessories
- Customized Gifts
- Handmade Products

Do not hard-code these as the only possible categories if the store owner needs to add more.

## 4.4 Order management

### Order list
Display fields available in the schema:
- Order reference/ID
- Customer
- Order date
- Item count
- Total amount
- Current status
- Actions

### Search and filters
- Search by order ID/reference.
- Search by customer name or phone only if those fields are available and access is authorized.
- Filter by status.
- Filter by date range.
- Sort newest/oldest.

### Order details view
Show:
- Order reference
- Created date
- Customer details permitted to the admin
- Ordered products and quantities
- Price/total breakdown if stored
- Delivery/shipping details only if collected by the existing website
- Current status
- Status history if the database stores it

### Status workflow
The PRD does not prescribe exact status names. Use the existing database enum/status values if already defined. If no workflow exists, propose and document a compatible workflow before changing the schema.

Suggested operational labels:
- Pending
- Confirmed
- Processing
- Ready
- Shipped (only if shipping is part of the actual process)
- Completed
- Cancelled

Do not invent a shipping integration or claim a parcel is shipped without an actual shipping process.

### Status changes
- Admin can update status only through an authorized database operation.
- Validate allowed transitions in the database where practical.
- Record who changed the status and when if an order status history/audit structure exists or is added.
- Show confirmation for cancellation.
- Show a success message only after the database confirms the update.
- Prevent duplicate or invalid status updates.

### Loyalty integration
The existing PRD says every placed order is stamped once and cancellation removes one stamp. This must remain enforced by database triggers, not by browser code. Admin status changes must not bypass or duplicate the trigger behavior. Inspect the existing trigger implementation and test the place/cancel cases.

## 4.5 Customer management

### Customer list
Show only information that exists and is permitted:
- Customer name/display name
- Phone number (mask in list view where appropriate)
- Registration date
- Total orders
- Loyalty stamp balance
- Reward status

### Customer details
- Customer profile details available in the database.
- Order history.
- Loyalty card progress.
- Reward availability.
- Relevant account creation date.

### Privacy and access
- Admin access must be enforced by RLS.
- Do not expose customer data to visitors or other customers.
- Avoid unnecessary personal data in logs.
- Do not add email, address, or demographic fields unless the product already collects them and the owner needs them.

## 4.6 Loyalty & Rewards management

The PRD's default loyalty target is 10 stamps.

### Overview
- Default stamp target: 10.
- Total loyalty members (if countable).
- Rewards available (if stored).
- Recently completed cards (if available).

### Customer loyalty table
- Customer
- Current stamp count
- Target
- Progress indicator
- Reward available / not available
- Last stamp event (if recorded)

### Settings
- Allow authorized admin to view and update the stamp target only if the current schema has a settings mechanism or a safe migration is added.
- Default remains 10.
- Validate target as a positive integer.
- Show a warning before changing the target because it changes how progress is displayed.
- Do not silently reset customer balances when target changes.

### Stamp integrity
- Do not add client-side buttons that directly increment or decrement a customer's stamp count.
- Do not allow the admin panel to directly overwrite loyalty balances.
- Stamp changes must be generated by trusted database triggers according to the PRD:
  - Every placed order is stamped once.
  - Cancelling an order removes one stamp.
- Provide a read-only stamp event/history view if the schema supports it.
- If a manual correction process is genuinely needed, design it as a separately audited server-side operation with explicit owner approval; do not implement an insecure browser update.

## 4.7 Media Library

### Purpose
Provide a central view of product and website images stored in Supabase Storage.

### Features
- Browse images in a responsive grid.
- Show preview, file name, file size, and upload date if available.
- Upload images to the correct bucket.
- Search by filename if metadata is available.
- Copy image URL/path where appropriate.
- Show upload progress and failure states.
- Prevent unauthorized uploads and deletes using Storage policies.
- Warn before deleting an image referenced by a product.
- Do not expose private storage objects through guessed public URLs.

### Bucket
The PRD specifies a public `product-images` bucket. Inspect its current configuration and existing policies before changing them. A public-read bucket does not mean public write/delete access.

## 4.8 Website Settings

Create a settings page for store-owner-editable values only where a safe persistence mechanism exists.

Suggested sections:
- Store identity: display name, logo.
- Contact: store phone/contact details.
- Social links.
- Homepage announcement/banner content.
- Featured product selection.
- Loyalty target (link to Loyalty settings rather than duplicate state).

Important:
- The PRD does not currently define a settings table or all these fields. Inspect the schema first.
- If needed, create a documented `site_settings` table or equivalent with a safe migration and strict admin-only write policy.
- Do not put editable settings in browser localStorage as the source of truth.
- Do not expose private credentials in settings.
- If a setting is not implemented, label it as unavailable or omit it rather than showing a fake control.

## 4.9 Activity Log

Record important administrator actions if an audit table or safe server-side mechanism is available:
- Product created/updated/archived.
- Order status changed.
- Settings changed.
- Image uploaded/deleted.
- Loyalty configuration changed.

Each record should include:
- Action type
- Relevant record identifier
- Admin UID
- Timestamp
- Minimal safe summary

Audit records must be written through a trusted database function/trigger or other server-side mechanism that cannot be forged by a browser. Do not treat a client-generated log entry as a trustworthy audit trail.

If a secure audit implementation is outside the existing setup, document the gap rather than creating a misleading activity log.

## 4.10 Notifications

Optional enhancement:
- In-app notification list for new orders or important events.
- Only implement if a real event source exists (for example, database changes or persisted notifications).
- Do not show fake notification dots or counts.
- Do not add email/SMS sending unless an approved provider and secure server-side integration are configured.

---

# 5. Database and Supabase implementation guidance

## 5.1 Inspect before migrating

First inspect `supabase/schema.sql` and all migrations. Reuse existing table and column names. Do not blindly create duplicate tables.

The PRD references these data concepts:
- `admins`
- profiles/customers
- products
- orders
- loyalty cards
- product images in Storage
- settings (not yet specified in the PRD)

The actual schema determines exact table and column names.

## 5.2 RLS policy expectations

Write or verify policies so that:
- Visitors can read only active/public product data as intended by the existing site.
- Customers can read and create only their own permitted records.
- Customers cannot edit product data, settings, order status, or admin records.
- Only the UID in `admins` can perform administrator operations.
- Only authorized admins can upload/update/delete protected Storage objects.
- No policy grants broad write access to `anon` or all authenticated users.

Use the actual Supabase Third-Party Auth JWT claims configured for Firebase. Verify the claim mapping from the Supabase project configuration and test it. Do not assume `auth.uid()` maps to the Firebase UID without checking the integration.

## 5.3 Database functions and triggers

- Keep loyalty stamp logic in database triggers as required.
- Make trigger behavior idempotent so an order cannot earn duplicate stamps.
- Ensure cancellation removes exactly the corresponding stamp once.
- Ensure repeated updates do not repeatedly remove stamps.
- Add constraints for non-negative prices and valid values where appropriate.
- Use transactions for multi-step operations.
- Do not perform privileged admin writes using a service-role key in the browser.

## 5.4 SQL migration discipline

If schema changes are necessary:
1. Add a new numbered migration or update the project's existing migration convention.
2. Include comments explaining the purpose.
3. Add constraints and indexes where useful.
4. Add RLS policies in the same migration when appropriate.
5. Keep existing data intact.
6. Document how to apply and verify the migration.
7. Never run destructive SQL without explicit owner approval.

---

# 6. Frontend behavior and quality

## 6.1 Loading and empty states

Every data-driven page must have:
- Loading state/skeleton.
- Empty state.
- Error state with retry.
- Success feedback after confirmed writes.

Example empty messages:
- Products: `No products yet. Add your first product to start building your catalogue.`
- Orders: `No orders match these filters.`
- Customers: `No customers found.`
- Media: `No images uploaded yet.`

## 6.2 Search, filtering, and pagination

- Search should debounce input where appropriate.
- Filters must affect the actual Supabase query or the displayed result set.
- Pagination must not silently drop records.
- Keep the current filter state when returning from a details view if feasible.
- Provide a clear `Reset filters` action when multiple filters exist.

## 6.3 Forms and validation

- Use semantic labels and native input types.
- Validate required values before sending requests.
- Display field-specific errors.
- Prevent double submissions while a request is in progress.
- Preserve user input when a non-destructive request fails.
- Show a confirmation step for destructive actions.

## 6.4 Accessibility

- Semantic HTML landmarks and headings.
- Keyboard-operable navigation, menus, tables, and dialogs.
- Visible keyboard focus.
- Proper label/input associations.
- ARIA only where native HTML is insufficient.
- Do not communicate status by color alone.
- Respect `prefers-reduced-motion`.
- Ensure readable contrast for muted text and status badges.

## 6.5 Performance

- Load only the page's required JavaScript where possible.
- Avoid repeated full-table queries.
- Use pagination and select only required columns.
- Optimize product thumbnails.
- Avoid large animation libraries.
- Do not block the entire admin UI while a small component loads.
- Use safe DOM APIs; avoid injecting untrusted database content through `innerHTML`.

---

# 7. Suggested dashboard wireframe

Use this as the layout guide, not as a source of fake data.

```text
┌──────────────────────┬────────────────────────────────────────────────────┐
│ AAA GALAXY           │ Dashboard                         Admin profile     │
│                      ├────────────────────────────────────────────────────┤
│ OVERVIEW             │ Here's an overview of your store.   [Last 30 days] │
│  Dashboard           │                                                    │
│                      │ ┌────────────┐ ┌────────────┐ ┌───────────┐ ┌─────┐ │
│ STORE MANAGEMENT     │ │ Products   │ │ Orders     │ │ Customers │ │ ... │ │
│  Products            │ │ real count │ │ real count │ │ real count│ │ ... │ │
│  Orders              │ └────────────┘ └────────────┘ └───────────┘ └─────┘ │
│  Customers           │                                                    │
│  Loyalty & Rewards   │ ┌────────────────────────────┐ ┌─────────────────┐ │
│  Media Library       │ │ Orders over time           │ │ Order status    │ │
│                      │ │ chart                      │ │ breakdown       │ │
│ CONFIGURATION        │ └────────────────────────────┘ └─────────────────┘ │
│  Website Settings    │                                                    │
│  Activity Log        │ ┌────────────────────────────────────────────────┐ │
│  Security            │ │ Recent orders                                  │ │
│                      │ │ order | customer | date | total | status       │ │
│                      │ └────────────────────────────────────────────────┘ │
│                      │                                                    │
│ Admin profile        │ [Add Product] [View Orders] [Manage Loyalty]       │
└──────────────────────┴────────────────────────────────────────────────────┘
```

---

# 8. Suggested implementation order

Build and verify incrementally. Do not generate every page as disconnected mock HTML.

### Phase 1 — Audit and secure foundation
- Inspect repository and schema.
- Confirm Firebase-to-Supabase authentication works.
- Implement admin identity verification.
- Verify `admins` table and RLS.
- Protect all admin routes and queries.
- Create the shared light admin shell.

### Phase 2 — Core operations
- Dashboard with real counts and recent orders.
- Product list, add/edit, image upload, archive.
- Order list, details, status update.
- Test loyalty triggers for order placement and cancellation.

### Phase 3 — Store management
- Customer list and details.
- Loyalty & Rewards overview and settings.
- Media Library.

### Phase 4 — Configuration and audit
- Website Settings with persisted values.
- Secure Activity Log if feasible.
- Optional real notifications.

### Phase 5 — Responsive polish and testing
- Desktop, tablet, and mobile layouts.
- Keyboard and accessibility checks.
- Error, loading, and empty states.
- Security regression tests.
- Confirm existing customer website still works.

---

# 9. Required test checklist

## Authentication and authorization
- [ ] Signed-out visitor cannot access admin data.
- [ ] Signed-in non-admin cannot access admin data or perform admin writes.
- [ ] UID in `admins` can access permitted admin features.
- [ ] Refreshing an admin page re-checks the session and authorization.
- [ ] Signing out removes access.
- [ ] Admin access is enforced by RLS, not just JavaScript.

## Products and images
- [ ] Admin can create a product.
- [ ] Admin can edit a product.
- [ ] Admin can deactivate/archive a product.
- [ ] Product image upload works.
- [ ] Unauthorized users cannot upload, update, or delete product images.
- [ ] Customer-facing product listing shows only intended active products.
- [ ] Historical orders remain intact when a product is archived.

## Orders and loyalty
- [ ] Admin can view orders.
- [ ] Admin can view permitted order/customer details.
- [ ] Admin can update only valid order statuses.
- [ ] Order placement adds exactly one stamp.
- [ ] Repeated order updates do not add duplicate stamps.
- [ ] Cancelling an order removes exactly one stamp.
- [ ] Repeated cancellation updates do not remove extra stamps.
- [ ] Loyalty balance cannot be directly changed by browser code.

## UI and responsiveness
- [ ] Light theme matches the exact tokens in this document.
- [ ] No dark sidebar or dark dashboard surface is present.
- [ ] Desktop layout is aligned and spacious.
- [ ] Tablet navigation works.
- [ ] Mobile drawer opens and closes accessibly.
- [ ] No horizontal page overflow on mobile.
- [ ] Loading, empty, and error states are present.
- [ ] Buttons and filters perform real actions.
- [ ] Keyboard focus is visible.

## Secrets and deployment
- [ ] No service-role key appears in frontend files.
- [ ] No secret environment file is committed.
- [ ] Vercel deployment works.
- [ ] Existing customer pages still work.
- [ ] Setup and migration steps are documented.

---

# 10. Project owner's setup checklist

The PRD specifies the following setup sequence. Verify what is already complete and ask the owner only for missing actions.

1. Enable Firebase Phone Authentication.
2. Add `localhost`, `127.0.0.1`, and the Vercel domains to Firebase authorized domains.
3. Create/configure the Supabase project and enable its Firebase Third-Party Auth integration.
4. Run `supabase/schema.sql` and any new reviewed migrations.
5. Create the public `product-images` Storage bucket.
6. Fill public values in `js/config.js`.
7. After the owner's first login, add the owner's Firebase UID to the `admins` table using a trusted setup method.
8. Deploy to Vercel and test on a real phone.

Never ask the owner to paste a service-role key into frontend code or commit it to the repository.

---

# 11. Final response expected from the coding assistant

When implementation is complete, report:

1. What admin pages and features were implemented.
2. Which existing files were changed or added.
3. Which SQL migrations were created and why.
4. Which commands or manual setup steps the owner must perform.
5. Which security policies were added or verified.
6. Which tests were run and their results.
7. Any feature that could not be completed because the existing schema or provider setup does not support it.

Do not claim a feature is complete if it is only a visual placeholder.

**End of specification.**
