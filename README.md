# RAW NOTE

RAW NOTE is an independent fragrance storefront for Pakistan, with prices in PKR, guest checkout, order and inventory management, and an authenticated admin dashboard.

## Run locally on Windows

Install **Node.js 22 or newer with npm** and choose one PostgreSQL option. Use **Docker Desktop** for the included PostgreSQL container, a **native PostgreSQL** installation, or an existing PostgreSQL connection. PowerShell examples use `npm.cmd` so they also work when PowerShell blocks npm script shims.

- [Download Node.js](https://nodejs.org/en/download)
- [Install Docker Desktop on Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
- [Download PostgreSQL for Windows](https://www.postgresql.org/download/windows/)

Open PowerShell in this project folder and run:

```powershell
npm.cmd ci
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Open `.env`. Paste the generated value into `AUTH_SECRET`, set `ADMIN_EMAIL` and choose an `ADMIN_PASSWORD` of at least 14 characters and at most 72 UTF-8 bytes. Set `SEED_DEMO=true` for a first run with testable catalogue data. Leave the site URLs at `http://localhost:3000` for these commands.

If you have Docker Desktop running, start PostgreSQL:

```powershell
docker compose up -d --wait
```

If you use native or hosted PostgreSQL, skip Docker. Create an empty database owned by your application database user and set `DATABASE_URL` to its PostgreSQL connection string. Use a UTF-8 database and include the database host’s required SSL settings. URL-encode special characters in the database username or password.

```powershell
npm.cmd run db:migrate
npm.cmd run db:seed
npm.cmd run dev
```

Open [the storefront](http://localhost:3000) or [the admin sign-in](http://localhost:3000/admin). Sign in with the admin email and password you set. Entering bank details and enabling Bank Transfer under **Admin → Settings** makes that method available on checkout. For test orders, enter test bank details and a made-up transaction reference.

The demo seed initializes seven products with 30 ml, 50 ml and 100 ml variants, explicit sample pricing and stock, and concept imagery. It preserves existing products, settings and credentials on repeat runs. Use a separate empty database when switching from demo to launch. With `SEED_DEMO=false`, the seven editable products start as drafts with inactive variants.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start the Next.js development server |
| `npm.cmd run typecheck` | Generate Prisma Client and check TypeScript |
| `npm.cmd test` | Test money, checkout validation and upload constraints |
| `npm.cmd run build` | Generate Prisma Client and build Next.js for production |
| `npm.cmd start` | Run the production build locally |
| `npm.cmd run db:migrate` | Apply committed Prisma migrations |
| `npm.cmd run db:seed` | Generate Prisma Client and seed the configured database |
| `npm.cmd run db:studio` | Open Prisma Studio against the configured database |
| `npx.cmd prisma migrate dev --name change_name` | Create a migration against a development database |
| `npx.cmd prisma migrate status` | Check the configured database’s migration state |

To stop local development, press Ctrl+C in the web server terminal. On Windows, stop the development server before running build, seed, or typecheck because the running server holds the Prisma engine file open. If you chose Docker, `docker compose down` stops PostgreSQL and preserves its named volume.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET`, `AUTH_URL` | Auth.js session secret and trusted application URL |
| `NEXT_PUBLIC_SITE_URL` | Absolute public URL for canonical links and crawl metadata |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Initial admin credentials used by the seed |
| `SEED_DEMO` | Use `true` only on a disposable local or isolated QA database |
| `TRUST_PROXY` | Enable only when your trusted reverse proxy supplies a sanitized client IP |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional. Enable signed, server-side product gallery uploads |
| `RESEND_API_KEY`, `RESEND_FROM` | Optional. Enable transactional and newsletter subscription notices from a verified sender |

The storefront works without Cloudinary and Resend. The initial product gallery uses locally bundled WebP images. Bank payment proofs stay private in PostgreSQL and can only be downloaded by an admin. Resend acceptance and delivery are distinct events. The storefront reports the saved order or subscription without promising delivery of an email.

## Verify a purchase

1. In the collection, search for a perfume and select a bottle size. Add it to the bag, change the size or quantity, and open Checkout.
2. Place a Cash on Delivery order. Check that **Admin → Orders** shows a pending order, and that **Inventory** shows one deduction.
3. Enable Bank Transfer in **Settings**, then place a second test order with a reference and optional JPEG, PNG or WebP payment proof up to 1.5 MB. Verify payment from its admin order page.
4. Cancel an unpaid and unshipped order. Check that **Inventory** records its restock. Admin records completed refunds after settling them outside the app.
5. Check that an unauthenticated session is redirected from `/admin` and cannot download a proof.

## Deploy with GitHub and Vercel

1. Create a production PostgreSQL database distinct from your demo database. Configure its connection URL for the application and use a direct connection to apply Prisma migrations if the hosted runtime uses a pooler.
2. From an authorized terminal, set the production database variables and run `npm run db:migrate`, then `npm run db:seed` with `SEED_DEMO=false`. Keep initial admin provisioning credentials in your terminal or secret manager. The deployed app only needs the resulting user record.
3. Push the source to a GitHub repository you control. Import it in Vercel as Next.js. Choose Node.js 22 or newer, use the default Next.js output and the repository’s build command, and set the runtime environment variables. Use separate settings and databases for public production and any preview environments.
4. In admin, review and replace sample descriptions and gallery assets, enter verified notes, prices and sizes, record actual stock, then clear the demo marker and activate the products. Set store contact, delivery and payment details.
5. Verify production login, checkout, proof access, cancellation and restock, canonical URLs and sitemap. Test actual Resend delivery and Cloudinary upload if the services are configured.

Cash on Delivery and manual Bank Transfer are implemented. Online payment awaits a selected Pakistani gateway and merchant credentials. The server-side provider contract is in `src/lib/online-payment.ts`. A gateway implementation must verify signatures against the raw webhook body, reconcile the provider reference, order reference, amount and currency, persist event IDs for idempotency, and pass provider sandbox testing before enabling it.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, shadcn-style Radix and CVA components, Framer Motion, Lucide, React Hook Form, Zod, PostgreSQL, Prisma, Auth.js, Cloudinary and Resend. PKR amounts are stored in integer paisa. Original concept photography and the Cormorant Garamond and Inter font licenses are under `public/`.

See [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for actual verification and [CHANGELOG.md](CHANGELOG.md) for the release history.


