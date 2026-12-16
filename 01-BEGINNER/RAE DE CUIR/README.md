# RAE DE CUIR?

A responsive leather goods storefront with a Supabase-powered account flow, protected product catalogue admin, and persistent light/dark theme.

## Run locally

Serve this folder over HTTP (ES modules and OAuth callbacks do not work when opening the HTML files directly), for example:

```powershell
Set-Location "01-BEGINNER\RAE DE CUIR"
npx http-server -p 8080
```

Open the address printed by the server. `supabase-config.js` contains this project's public publishable key; it must never contain a `service_role` or other secret key.

## Connect Supabase

1. `supabase-config.js` is connected to the current Supabase project using its **Project URL** and public **publishable key**. Never put a `service_role` or other secret key in this browser app.
2. In the Supabase SQL Editor, run `supabase/schema.sql`. It creates the products table and row-level security policies. Until this is done, the storefront shows its preview catalogue. Public visitors can read active products; only users whose trusted JWT `app_metadata.role` is `admin` can add, edit, hide, or delete catalogue items.
3. In **Authentication → Settings**, enable email/password auth, set the minimum password length to **8**, and enable leaked-password protection. The signup form enforces the same 8-character minimum without requiring a symbol or uppercase letter.
4. Add your local and deployed URLs to Supabase's allowed redirect URLs. Configure Google and Apple OAuth credentials under **Authentication → Providers**. For phone sign-in, enable phone auth and configure an SMS provider; SMS delivery may incur provider charges.
5. Register the intended admin email through the normal account form. Replace `YOUR_ADMIN_EMAIL@example.com` in `supabase/promote-initial-admin.sql`, run that script once in the SQL Editor, then sign out and back in so the refreshed JWT contains the admin role.
6. Open `admin.html` and sign in with that admin account to manage product names, categories, descriptions, prices, image links, inventory, and storefront visibility.

## Included

- Product search, category filters, sort options, and a cart with browser-local persistence
- NGN product pricing for the Nigeria pilot and non-binding, state-zone delivery estimates for review
- Supabase email/password signup, sign-in, reset-password, Apple/Google OAuth, and phone OTP flows
- Three-step signup that blocks progress until the current step is valid; password must be at least 8 characters and match the confirmation
- Admin product create/read/update/delete and stock/visibility controls, protected by Supabase row-level security
- Responsive light and dark themes with saved preference

The Nigeria delivery amounts shown in the storefront are draft planning estimates, not researched courier quotes: Lagos ₦5,000; South West ₦7,000; South East/South South ₦10,000; North Central/FCT ₦12,000; North West ₦14,000; North East ₦16,000. Confirm actual tariffs, delivery times, and product parcel weights/dimensions with a carrier before using them. The storefront uses NGN as its product-price currency; foreign currency conversion and international checkout are not enabled.

The cart and displayed totals run in the browser and are not authoritative for an order. Tax is not calculated because no tax provider or tax configuration is connected. Order creation, stock reservation, fulfillment, refunds, and provider-hosted Paystack/PayPal payments are not implemented; checkout is intentionally unavailable and no payment details are collected. Before accepting real orders, implement a server-side checkout that revalidates prices and inventory, configure tax and approved shipping rates, and connect eligible payment accounts using server-side secrets only. Publish real privacy and terms pages, set production redirect URLs, and configure each auth provider before inviting customers.
