# MediShop

MediShop is a full-stack pharmacy management and shopping demonstration application.
Live : https://pharmacymanagement-umber.vercel.app/
## Stack

- Spring Boot 3.5.16
- Spring Security with JWT and BCrypt
- Spring Data JPA with H2 locally and PostgreSQL in production
- React 18, TypeScript, Vite, and custom CSS

## Run

Start the backend:

```powershell
mvn spring-boot:run
```

Start the frontend:

```powershell
npm install
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`.

## Demo accounts

These seeded accounts and one-click demo logins are for local development only:

Administrator:
- `admin@medishop.local`
- `Admin@123`

Customer:
- `demo.customer@medishop.local`
- `Customer@123`

Demo accounts are seeded through the backend and stored in the local H2 file database at `data/medishop`.
The production profile disables these shared accounts and creates the first administrator from `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD`.

## Demo order lifecycle

The customer demo supports adding products to a cart, entering a delivery address, and approving a local test payment. Successful checkout creates a persistent order, records a `TEST_PAID` payment marker, and deducts the purchased quantity from inventory.

Admins can advance orders through `PLACED → CONFIRMED → PACKED → DISPATCHED → DELIVERED`. Orders can be cancelled before packing; cancelling restores the reserved stock and marks the local test payment `TEST_REFUNDED`. Invalid or skipped status changes are rejected.

Customer order tracking, admin order fulfillment, the admin dashboard, and inventory refresh automatically every five seconds. Status changes and their timestamps are saved with the order and displayed in both portals.

This is a full local demo workflow, not a live payment or courier integration. No real money is charged and no physical parcel is dispatched; admins simulate the fulfillment steps.

The public demo is not approved for real medical, prescription, address, payment, or other personal data. Use fictional information only. It is not a real pharmacy service or medical advice.

## Product images

Every catalog item displays package artwork by default. Administrators can replace it with a product photo from **Admin → Medicines → Add medicine/Edit**. Uploaded JPG, PNG, WebP, or GIF files up to 2 MB are saved with the medicine record and returned in the customer catalog API.

## Public deployment: Vercel + Render

The frontend is a Vercel static site; the Spring Boot API and PostgreSQL database run on Render. `vercel.json` configures the Vite build and client-side routes, and `Dockerfile` builds the API with Java 17. No cloud resources have to be created to run the app locally.

1. Create a PostgreSQL database and Docker web service on Render from this repository.
2. Set `SPRING_PROFILES_ACTIVE=prod`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` from the Render database connection details.
3. Set `APP_JWT_SECRET` to a unique random value of at least 32 characters. Set `APP_ADMIN_EMAIL` and a unique `APP_ADMIN_PASSWORD` of at least 16 characters for the first production startup. Do not reuse the local demo credentials.
4. Deploy the Vercel project from the repository root and set `VITE_API_URL` to the Render API's HTTPS origin.
5. Set `APP_CORS_ALLOWED_ORIGINS` on Render to the exact Vercel HTTPS origin, then redeploy the API.

Configure secrets in the hosting providers, not in GitHub or chat. `.env.example` lists the required variable names and placeholder values; never replace those placeholders with real secrets in a committed file. Production startup fails if the JWT secret or database settings are missing, and shared demo accounts are not created.

If login or registration reports that account services are not connected, add `VITE_API_URL` in the Vercel project's **Settings → Environment Variables** using the Render web service's public HTTPS origin (for example, `https://your-api.onrender.com`), select the Production environment, and redeploy the frontend. The frontend cannot create accounts until this API URL points to a running backend.

## Validation

```powershell
mvn test
npm run build
```
