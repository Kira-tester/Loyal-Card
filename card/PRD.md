<<<<<<< HEAD
# PRD: AAA Galaxy Website

## 1. Overview
AAA Galaxy sells resin products and kundan accessories. This website lets customers browse products, log in with their phone number, place orders, and collect loyalty stamps. One admin manages products, orders and loyalty rules from the same site.

- Instagram: aaa_galaxy_art
- WhatsApp contact shown on home page

## 2. Goals
- Show products clearly on mobile (most customers will use a phone).
- Phone OTP login, with no passwords to remember.
- Loyalty card: 10 stamps per card, automatic stamping.
- One admin can add and edit products and photos without touching code.

## 3. Non-goals (version 1)
- Online payment gateway
- Multiple admins or an editor role
- Native mobile app
- Email login (phone OTP only)

## 4. Users and roles
| Role | Can do |
|------|--------|
| Visitor (not logged in) | View home, menu, search |
| Customer (logged in) | Everything above, plus place orders, view own history, own loyalty card, own account |
| Admin (exactly 1) | Everything above, plus add/edit/hide products, upload photos, update order status, change stamp rules |

Customers never see any admin screen or link.

## 5. Tech stack
| Part | Choice |
|------|--------|
| Frontend | Plain HTML, CSS, vanilla JavaScript (ES modules), JSON for sample data. No framework, no build step |
| Login | Firebase Authentication, phone OTP |
| Database and image storage | Supabase (Postgres + Storage) |
| Auth link | Supabase Third-Party Auth with Firebase (Firebase ID token is sent with every Supabase request) |
| Code hosting | GitHub |
| Web hosting | Vercel (static site) |
| Local testing | VS Code Live Server |

Do not use Supabase Auth. Never expose the Supabase `service_role` key anywhere.

## 6. Folder structure
```
aaa-galaxy/
├── index.html
├── menu.html
├── card.html
├── history.html
├── account.html
├── admin.html
├── css/style.css
├── js/
│   ├── config.js      (Firebase config, Supabase URL + anon key)
│   ├── auth.js        (Firebase OTP login)
│   ├── db.js          (Supabase client + queries)
│   └── app.js         (shared UI logic)
├── data/products.json (optional sample products)
└── supabase/schema.sql
```

## 7. Pages and features
1. **Home**: featured products, contact details (WhatsApp, Instagram), login button.
2. **Menu**: all active products with photo, name, price, category filter.
3. **Search**: search products by name or category.
4. **My Card** (loyalty): shows stamps out of 10, progress, reward status.
5. **History**: customer's past orders and statuses.
6. **Account**: name and phone number, log out.
7. **Admin** (admin only): add/edit/hide products, upload photos, update order status, edit loyalty stamp count rule.

Design: mobile-first, fast loading, simple and clean, matching the resin/kundan jewellery brand.

## 8. Login flow (Firebase phone OTP)
1. Customer enters phone number (with +91 country code).
2. Invisible reCAPTCHA runs, Firebase sends the OTP by SMS.
3. Customer enters the code, Firebase signs them in.
4. On first login, create a row in `profiles` with their Firebase UID and phone.
5. Every Supabase request uses the Firebase ID token (`accessToken` option in `createClient`).

## 9. Loyalty card rules
- Each order gives +1 stamp.
- If an order is cancelled, -1 stamp.
- Default is 10 stamps per card; the admin can change this in `settings`.
- When a card is full, mark it completed (reward available) and start a new card on the next order.
- Stamps are changed only by a database trigger, never by browser code.

## 10. Database connection steps

### 10.1 Firebase
1. Create a Firebase project, then **Authentication → Sign-in method → Phone → Enable**.
2. Add authorized domains: `localhost`, `127.0.0.1`, and the Vercel domain.
3. Add a Web app, copy the config into `js/config.js`.
4. Make sure the Firebase ID token carries the claim `role: "authenticated"` (custom claim or blocking function). Follow Supabase's current "Firebase Auth" guide. A Firebase paid plan may be needed for this.

### 10.2 Supabase
1. Create a project; copy Project URL and anon key into `js/config.js`.
2. **Authentication → Third-Party Auth → Add Firebase**, enter the Firebase project ID.
3. Run `supabase/schema.sql` (section 11) in the **SQL Editor**.
4. Create storage bucket `product-images` (public read).
5. Insert the admin's Firebase UID into `admins` after the first login (copy from Firebase → Authentication → Users).

### 10.3 Connecting in code
`js/db.js`:
```js
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { auth } from "./auth.js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  accessToken: async () => (await auth.currentUser?.getIdToken()) ?? null,
});
```
`js/auth.js` initialises Firebase, exports `auth`, `setupRecaptcha`, `sendOtp(phone)` and `verifyOtp(code)` using the Firebase Web SDK.

Pin SDK versions and check the current docs when building.

### 10.4 Deploy
Push to GitHub, import into Vercel as a static site, add the Vercel domain in Firebase authorized domains, then test on the live URL.

## 11. Database schema (`supabase/schema.sql`)
Review before running.

```sql
create table profiles (
  id text primary key,                 -- Firebase UID
  phone text,
  name text,
  created_at timestamptz default now()
);

create table admins (firebase_uid text primary key);

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10,2) not null,
  category text,
  image_url text,
  active boolean default true,
  created_at timestamptz default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  items jsonb not null,
  total numeric(10,2) not null,
  status text not null default 'placed'
    check (status in ('placed','completed','cancelled')),
  created_at timestamptz default now()
);

create table loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  stamps int not null default 0,
  stamps_required int not null default 10,
  completed boolean not null default false,
  created_at timestamptz default now()
);

create table settings (key text primary key, value text not null);
insert into settings values ('stamps_required', '10');

-- Helpers
create or replace function public.current_uid() returns text
language sql stable as $$ select auth.jwt()->>'sub' $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where firebase_uid = auth.jwt()->>'sub')
$$;

-- Row Level Security
alter table profiles enable row level security;
alter table admins enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table loyalty_cards enable row level security;
alter table settings enable row level security;

create policy "products read" on products for select using (active or public.is_admin());
create policy "products admin write" on products for all
  using (public.is_admin()) with check (public.is_admin());

create policy "profile own read" on profiles for select using (id = public.current_uid());
create policy "profile own insert" on profiles for insert with check (id = public.current_uid());
create policy "profile own update" on profiles for update
  using (id = public.current_uid()) with check (id = public.current_uid());

create policy "orders read" on orders for select
  using (user_id = public.current_uid() or public.is_admin());
create policy "orders insert own" on orders for insert
  with check (user_id = public.current_uid() and status = 'placed');
create policy "orders admin update" on orders for update
  using (public.is_admin()) with check (public.is_admin());

create policy "cards read" on loyalty_cards for select
  using (user_id = public.current_uid() or public.is_admin());
-- no insert/update policy: only the trigger below changes cards

create policy "settings read" on settings for select using (true);
create policy "settings admin write" on settings for all
  using (public.is_admin()) with check (public.is_admin());

-- Loyalty stamp logic
create or replace function public.apply_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
declare card loyalty_cards; req int;
begin
  select coalesce((select value::int from settings where key = 'stamps_required'), 10) into req;

  if tg_op = 'INSERT' then
    select * into card from loyalty_cards
      where user_id = new.user_id and completed = false
      order by created_at desc limit 1;
    if not found then
      insert into loyalty_cards (user_id, stamps_required)
        values (new.user_id, req) returning * into card;
    end if;
    update loyalty_cards
      set stamps = stamps + 1, completed = (stamps + 1 >= stamps_required)
      where id = card.id;

  elsif tg_op = 'UPDATE' and new.status = 'cancelled' and old.status <> 'cancelled' then
    update loyalty_cards
      set stamps = greatest(stamps - 1, 0), completed = false
      where id = (select id from loyalty_cards
                  where user_id = new.user_id and stamps > 0
                  order by created_at desc limit 1);
  end if;
  return new;
end $$;

create trigger orders_stamp_ins after insert on orders
  for each row execute function public.apply_stamp();
create trigger orders_stamp_upd after update of status on orders
  for each row execute function public.apply_stamp();

-- Storage: only admin can change product images
create policy "admin manages product images" on storage.objects for all
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
```

## 12. Security requirements
- RLS enabled on every table.
- Customers can only read and create their own data.
- Only the admin (UID in `admins`) can edit products, order status, settings and images.
- Only the anon key and Firebase config appear in frontend code.
- `.gitignore` any local-only files; never commit secret keys.

## 13. Build order (for the AI assistant)
1. Create the folder structure and base CSS (mobile-first).
2. Build `config.js`, `auth.js`, `db.js`; get OTP login working.
3. Run `schema.sql`; test profile creation after login.
4. Menu and home pages reading products from Supabase.
5. Admin page: add/edit products and upload images.
6. Orders, history, then loyalty card page.
7. Search and account page.
8. Deploy to Vercel and test on a phone.

## 14. Test checklist
- OTP arrives and login works on a phone.
- A second number cannot see another customer's orders or any admin page.
- Admin can add a product with a photo; it appears on the menu.
- Placing an order adds one stamp; cancelling removes it; the 10th stamp completes the card.
- The live Vercel site works as well as localhost.

## 15. Open questions
- How do customers place an order (cart on the site, or request that the admin confirms via WhatsApp)? Payment is out of scope for version 1.
- How is a completed card's reward redeemed and recorded?
- Is the Firebase plan needed for SMS and the role claim acceptable in cost?
=======
# Product Requirements Document: Digital Loyalty Card
 
**Version:** 1.0
**Status:** Draft
**Date:** October 19, 2026
 
---
 
## 1. Overview
 
A free, web-based digital loyalty card for a small business. Customers scan one shared QR code at the counter, log in with email and password, and receive a stamp. After a set number of stamps they earn a reward.
 
## 2. Goals
 
- Increase repeat visits and customer retention.
- Replace paper stamp cards with a free digital solution.
- Launch with zero software cost (free-tier services only).
- Keep the customer flow under 15 seconds per visit.
### Non-Goals (v1)
- Native iOS/Android apps
- Payment processing or POS integration
- Points-per-dollar systems
- Multi-location support
## 3. Target Users
 
| User | Description | Needs |
|---|---|---|
| Customer | Walk-in shopper with a smartphone | Quick login, see stamp progress, know when reward is ready |
| Staff | Cashier or counter employee | Simple way to confirm stamps and redeem rewards |
| Owner/Admin | Business owner | See sign-ups, stamps, and redemptions; adjust rules |
 
## 4. User Flow
 
1. Customer scans the common QR code at the counter.
2. QR opens the loyalty web app URL.
3. Customer signs up or logs in with email and password.
4. App checks eligibility (cooldown, valid token) and adds one stamp.
5. Customer sees the updated stamp card.
6. At the target stamp count, the card shows "Reward ready."
7. Staff verify the card and mark the reward redeemed; stamps reset.
## 5. Functional Requirements
 
### 5.1 Authentication
- **FR-1:** Users can register with email and password.
- **FR-2:** Users can log in and log out.
- **FR-3:** Password reset via email.
- **FR-4:** Sessions persist so returning customers stay logged in.
### 5.2 Stamping
- **FR-5:** Scanning the QR code adds one stamp to the logged-in account.
- **FR-6:** Cooldown: one stamp per account every 4 hours (configurable).
- **FR-7:** The QR contains a token that rotates daily, so old photos stop working.
- **FR-8:** A "Stamp added" confirmation screen is shown so staff can verify it.
### 5.3 Loyalty Card
- **FR-9:** Display a stamp grid showing progress (e.g., 4 of 10).
- **FR-10:** Show "Reward ready" when the target is reached (default: 10).
- **FR-11:** Show stamp history with dates.
### 5.4 Redemption
- **FR-12:** Staff redeem a reward by entering a PIN or confirming on the customer's screen.
- **FR-13:** After redemption, stamps reset to zero and the redemption is logged.
### 5.5 Admin
- **FR-14:** Admin can set the stamp target, cooldown, and reward text.
- **FR-15:** Admin can view total customers, stamps issued, and rewards redeemed.
- **FR-16:** Admin can generate or rotate the daily QR token.
## 6. Non-Functional Requirements
 
- **Performance:** Page loads in under 3 seconds on 4G.
- **Compatibility:** Works on current iOS Safari and Android Chrome.
- **Availability:** Relies on free-tier hosting uptime.
- **Accessibility:** Readable text, sufficient contrast, tap targets at least 44px.
- **Installable:** PWA support so customers can add it to the home screen.
## 7. Security and Privacy
 
- Passwords handled only by Firebase Authentication (never stored in app code).
- Firestore security rules: users can read their own record only; stamps are written through validated logic.
- HTTPS enforced.
- Privacy notice at sign-up explaining what data is collected and why.
- Separate opt-in checkbox for marketing emails.
- Users can request deletion of their account and data.
- Compliance with applicable laws (e.g., GDPR, CCPA) depending on location.
## 8. Fraud Prevention
 
| Risk | Mitigation |
|---|---|
| Scanning repeatedly | 4-hour cooldown per account |
| Scanning from home | Daily rotating token; optional staff PIN |
| Fake accounts | Email verification |
| Staff misuse | Redemption log with timestamps |
 
## 9. Technical Approach
 
- **Front end:** HTML, CSS, JavaScript (PWA)
- **Authentication:** Firebase Authentication
- **Database:** Cloud Firestore
- **Hosting:** Firebase Hosting or Netlify (free tier)
- **QR generation:** Free generator (e.g., QRCode Monkey) pointing to the app URL with token
### Data Model (Firestore)
 
```
users/{uid}
  email, createdAt, stampCount, lastStampAt, marketingOptIn
 
stamps/{stampId}
  uid, createdAt, tokenUsed
 
redemptions/{redemptionId}
  uid, redeemedAt, confirmedBy
 
config/settings
  stampTarget, cooldownHours, rewardText, currentToken
```
 
## 10. Success Metrics
 
- Sign-ups in the first 30 days
- Percentage of customers with 2 or more stamps (repeat rate)
- Rewards redeemed per month
- Average time between visits (before vs. after launch)
- Fraud rate (stamps rejected by cooldown or invalid token)
## 11. Milestones
 
| Phase | Deliverable | Estimate |
|---|---|---|
| 1. Plan | Reward rules, data decisions, final PRD | 2 days |
| 2. Design | Card layout, screens, branding | 3 days |
| 3. Build | Auth, stamping, card UI, admin page | 1 to 2 weeks |
| 4. Test | iOS and Android, edge cases, staff trial | 3 to 5 days |
| 5. Deploy | Hosting, counter QR, privacy notice, staff training | 2 days |
| 6. Review | Check metrics, adjust reward and cooldown | After 30 days |
 
## 12. Risks and Assumptions
 
**Assumptions**
- Customers have smartphones with a camera and internet access.
- Free-tier limits are enough for the expected customer volume.
**Risks**
- Customers dislike creating accounts, which lowers sign-ups. *Mitigation: keep sign-up to two fields and offer a clear incentive.*
- Shared QR code is shared online. *Mitigation: rotating token and cooldown.*
- Free-tier limits exceeded. *Mitigation: monitor usage and upgrade if needed.*
## 13. Open Questions
 
- What is the exact reward (free item, discount)?
- Should rewards expire?
- Is a staff PIN required on every stamp, or only on redemption?
- Which countries' privacy laws apply?
## 14. Future Enhancements
 
- Apple Wallet and Google Wallet passes
- Push notifications or email campaigns
- Tiered rewards and referral bonuses
- POS integration and multi-location support
 
>>>>>>> 80190e5af45f4c86534ad5025c8b8e4c2cb490d1
