# AAA Galaxy Website PRD

## 1. Product overview
AAA Galaxy sells resin products and kundan accessories. Customers browse products, sign in with a phone OTP, place orders, view history, and collect loyalty stamps. One authorized admin manages products, orders, and loyalty settings.

## 2. Roles
- Visitor: browse active products and search.
- Customer: sign in with Firebase phone OTP, place orders, view own history and loyalty card.
- Admin: manage products, images, order status, and stamp settings.

## 3. Technical architecture
- Plain HTML, CSS, and JavaScript with no build step.
- Firebase Authentication for customer phone OTP.
- Supabase Postgres and Storage for profiles, products, orders, loyalty cards, and images.
- Supabase Third-Party Auth receives Firebase ID tokens.
- Vercel hosts the static site.

Do not expose the Supabase service-role key. Only public Firebase configuration and the Supabase anon key belong in frontend code.

## 4. Required pages
- Home
- Products/menu
- Search
- Loyalty card
- Order history
- Account
- Admin dashboard

## 5. Loyalty rules
- Every placed order is stamped once.
- Cancelling an order removes one stamp.
- The default card target is 10 stamps.
- When a card is full, the reward is available.
- Stamp changes are enforced by database triggers, not browser code.

## 6. Security
- Enable RLS on every data table.
- Customers may only read and create their own data.
- Only the UID recorded in `admins` may edit products, order status, settings, and images.
- Admin pages and customer data must never rely on browser-only authorization.
- Local environment files and secret keys must never be committed.

## 7. Setup
1. Enable Firebase phone authentication and add localhost, 127.0.0.1, and Vercel domains.
2. Create the Supabase project and enable its Firebase Third-Party Auth integration.
3. Run `supabase/schema.sql`.
4. Create the public `product-images` storage bucket.
5. Fill public values in `js/config.js`.
6. Add the admin Firebase UID to the `admins` table after the owner's first login.
7. Deploy to Vercel and test on a real phone.
