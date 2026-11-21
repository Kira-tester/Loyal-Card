# PRD: AAA Galaxy Website

Product Requirements Document for building the AAA Galaxy online shop with Antigravity.
Read this whole file first. Before writing any code, produce an implementation plan and wait for approval.

---

## 1. Overview

**Business:** AAA Galaxy sells handmade **resin products** and **kundan accessories**.

**Goal:** A mobile-first website where customers browse products, place orders, track order history, and collect loyalty stamps. A single admin manages products, photos, orders, and loyalty rules from the same website.

**Primary audience:** Customers in India, mostly on phones.

**Contact details (shown on the website):**
- Owner: Muthu Chellam
- Phone: 9600348543
- WhatsApp: +91 9976738158
- Instagram: https://www.instagram.com/aaa_galaxy_art?gwpx=MWgxeHU0MDlsMnFj
- Email: TODO (to be provided by the owner)

**Logo:** The owner will supply the logo file. Put it in `/public` and use it in the header.

---

## 2. Roles and Permissions

There are only two roles.

| Role | Permissions |
|---|---|
| **Admin** (1 account) | Add, edit, delete products and photos. View and manage all orders and change order status. Edit loyalty card rules. View dashboard stats. |
| **Customer** | Log in, browse products, search, place and cancel own orders (before delivery), view own history, view own loyalty card, manage own account. |

Rules:
- There is **no editor role**. The admin uploads products and photos through the Admin Dashboard in the same web app.
- Customers must never see or reach any admin page or feature.
- Admin protection must be enforced **on the server and in the database** (Row Level Security), not only by hiding buttons.
- Only one admin account in version 1.

---

## 3. Tech Stack

- **Frontend:** Next.js (React) with Tailwind CSS, mobile-first
- **Backend:** Supabase (Postgres database, Auth, Storage, Row Level Security)
- **Code:** GitHub repository
- **Hosting:** Vercel (secrets in environment variables, never in code)
- **Login v1:** Email login. Phone OTP is planned for a later version.
- **Payment v1:** Manual (Cash on Delivery or UPI paid directly to the owner). No payment gateway in version 1.
- **Images:** Supabase Storage (never store product images in GitHub or the project folder)

---

## 4. Design and Style

**Mood:** elegant, warm, handmade luxury. Resin art plus kundan jewellery.

**Colors:**

| Role | Hex |
|---|---|
| Primary (deep midnight purple) | `#2E1A47` |
| Accent (soft gold) | `#C9A24B` |
| Background (warm ivory) | `#FAF6EF` |
| Surface (white) | `#FFFFFF` |
| Text (charcoal) | `#2B2B2B` |
| Soft accent (rose) | `#E8B4C0` |
| Success | `#2E7D5B` |
| Danger | `#B3372F` |

If the supplied logo uses different main colors, adjust the palette to match the logo.

**Fonts:** Playfair Display (headings), Poppins (body). Both from Google Fonts.

**Layout rules:**
- Mobile-first and fully responsive.
- Product grid: 2 columns on mobile, 4 on desktop.
- Cards: rounded corners (12 to 16 px), soft shadow, square product images with a consistent crop.
- Large, easy-to-tap buttons. Keep good contrast (white text on dark purple only, never on gold).
- Subtle fade-in when cards load. Gold underline or sparkle beside section headings.
- Order status badges colored by status.

---

## 5. Navigation and Pages

### 5.1 Global navigation
A hamburger (3-bar) menu in the top corner opens a slide-in panel with:
1. Products
2. Search
3. My Loyal Card
4. History
5. Account

The logo is in the header. Admin users also see an "Admin Dashboard" link.

### 5.2 Home page
- Shows products (grid), with Resin and Kundan category chips at the top.
- Contact section at the bottom: tap-to-call, WhatsApp button, Instagram link, email once provided.

### 5.3 Products page
Two main categories, each with sub-categories and tags.

**Category 1: Resin Products**
- Keychain
- Jewellery
- Frames
- Varmala preservation
- Blood milk preservation
- Decor items
- Phone covers
- Baby things preservation
- Stationery

**Category 2: Kundan Accessories**
- Jewellery: Earrings, Rings, Bracelet, Invisible chain, Chain, Anklet, Necklace sets, Hip belts
- Brooches: Alligator clip, Centre clip, Saree pins, U-pins, Hair band, Baby shower, Marriage, Name brooches

Requirements:
- Customers can filter by category, sub-category, and tag.
- Product detail page: photos, name, description, price, category, tags, and an "Add to cart / Order" button.
- Product images are uploaded later by the admin (use placeholder images until then).
- Category and tag lists must be stored in the database so the admin can add new ones later.

### 5.4 Search page
- Shows recommendations: popular tags and categories.
- Customers can type their own search (matches name, tags, category, description).
- Shows the customer's recent searches (saved per user, with option to clear).

### 5.5 My Loyal Card page
See section 7.

### 5.6 History page
- Lists the customer's orders with status: Placed, In Progress, Delivered, Cancelled.
- Each order shows date, items, total, and status badge.
- Customer can cancel an order only while it is Placed.

### 5.7 Account page (customer)
- Profile: name, age, photo, other basic details.
- Options: change profile image, change email.
- Security and support, contact details, feedback form.

### 5.8 Admin Dashboard (admin only)
- **Stats:** total orders, how many Placed, In Progress, Delivered, Cancelled.
- **Products:** add, edit, delete products; upload and replace photos; manage categories and tags.
- **Orders:** view all orders, open one, change status.
- **Loyalty rules:** edit stamps needed, reward text, minimum order value.
- Customers must not be able to access any of these.

---

## 6. Orders and Payment

**Payment v1:** manual. The customer chooses Cash on Delivery or UPI (paid directly to the owner, with the owner's UPI details or WhatsApp contact shown after ordering). The admin confirms by changing the order status. No payment gateway integration in version 1. The code should keep payment separate so Razorpay can be added later.

**Order status flow:**
1. **Placed:** customer submits the order.
2. **In Progress:** admin confirms and starts work.
3. **Delivered:** admin marks as delivered.
4. **Cancelled:** customer (while Placed) or admin cancels.

Only the admin can change a status to In Progress or Delivered.

---

## 7. Loyalty Card

Each customer has one active loyalty card with **10 stamp slots**.

**Rules:**
- A stamp is added only when the admin marks an order **Delivered**.
- Each order can give a stamp only once (use a `stamp_given` flag to prevent double counting).
- Cancelled orders give no stamp.
- If an order that was already Delivered is later cancelled or returned by the admin, remove 1 stamp.
- At 10 stamps, the card becomes **Reward earned**. The admin gives the reward and marks it **Reward given**.
- After the reward is given, automatically create a new empty card.
- The admin can edit: stamps needed (default 10), reward text, minimum order value for a stamp.
- Keep a stamp history log: user, order, +1 or -1, date, admin who made the change.

**Card design:**
- Purple card with a gold border.
- 10 circles in two rows of 5. Empty circles have a gold outline. Filled circles show a gold star.
- A message such as "3 more orders to your reward."
- When full: "Reward earned" badge with a small celebration animation.

---

## 8. Database (Supabase / Postgres)

Suggested tables (adjust as needed, keep names clear):

- **profiles:** id (matches auth user), name, age, photo_url, phone, email, role (`admin` or `customer`), created_at
- **categories:** id, name, parent_id (for sub-categories), sort_order
- **tags:** id, name
- **products:** id, name, description, price, category_id, image_urls, is_active, created_at
- **product_tags:** product_id, tag_id
- **orders:** id, user_id, status, payment_method, total, stamp_given, created_at, updated_at
- **order_items:** id, order_id, product_id, quantity, price_at_order
- **loyalty_cards:** id, user_id, stamp_count, status (`active`, `reward_earned`, `reward_given`), created_at
- **loyalty_rules:** id, stamps_needed, reward_text, min_order_value, trigger_status
- **stamp_log:** id, card_id, order_id, change (+1 or -1), admin_id, created_at
- **recent_searches:** id, user_id, query, created_at
- **feedback:** id, user_id, message, created_at

Seed the database with the categories and sub-categories listed in section 5.3.

---

## 9. Security Requirements

- Enable Row Level Security on every table.
- Customers can read only active products and categories, and only their own profile, orders, loyalty card, stamp log, searches, and feedback.
- Only the admin role can create, update, or delete products, categories, tags, loyalty rules, and change order statuses.
- Admin pages and admin API actions must check the role on the server.
- Never expose Supabase service keys in the browser. Use environment variables.
- Validate all form input. Limit image uploads to image file types and a sensible size.
- Customers never see the words "admin" or "editor" anywhere in the customer interface.

---

## 10. Image Handling

- Product images are uploaded by the admin from the Admin Dashboard to Supabase Storage.
- Before saving, resize to a maximum of 1000 px wide and convert to WebP (target under 200 KB).
- Save the image URL in the products table.
- Only the admin can upload or delete images. Customers have read-only access.
- The logo and fixed site graphics stay in the project's `/public` folder.

---

## 11. Build Order for Antigravity

Build in small stages. Finish and test each stage in the browser before the next.

1. Project setup: Next.js, Tailwind, fonts, color theme, logo, header, hamburger menu, home page layout, contact section.
2. Supabase connection and login (email), profiles table, admin and customer roles.
3. Database tables, seed categories, Row Level Security.
4. Admin Dashboard: product add, edit, delete with image upload (resize to WebP).
5. Customer product pages: category, sub-category, tag filters, product detail.
6. Search page with recommendations and recent searches.
7. Cart and placing orders (manual payment).
8. History page and order cancellation.
9. Admin order management and status changes.
10. Loyalty card logic and card page.
11. Account page: profile, change photo and email, support, feedback.
12. Admin stats and loyalty rule editing.
13. Mobile testing, security checks, then deploy to Vercel through GitHub.

---

## 12. Testing Checklist

- A customer cannot open any admin page, even by typing the address.
- A customer cannot read another customer's orders or loyalty card.
- Stamps increase only when the admin marks Delivered, and only once per order.
- Stamps decrease when a Delivered order is cancelled or returned.
- A full card creates a reward and then a new empty card.
- The site works well on small phone screens.
- Images load quickly and are within the size target.

---

## 13. Out of Scope for Version 1

- Online payment gateway (planned later, for example Razorpay)
- Phone OTP login (planned later)
- Multiple admins or editors
- Reviews and ratings

---

## 14. Open Items for the Owner

- Email address for the contact section
- Logo file
- Final reward for a full loyalty card (discount, free item, etc.)
- UPI ID or payment instructions to show after ordering
- Which phone numbers to show publicly
- Minimum order value for a stamp (optional)
