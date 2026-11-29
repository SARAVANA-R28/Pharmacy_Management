# MediShop

MediShop is a full-stack pharmacy management and shopping demonstration application.

## Stack

- Spring Boot 3.5.16
- Spring Security with JWT and BCrypt
- Spring Data JPA and H2 file database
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

Administrator:
- `admin@medishop.local`
- `Admin@123`

Customer:
- `demo.customer@medishop.local`
- `Customer@123`

Demo accounts are seeded through the backend and stored in the local H2 file database at `data/medishop`.

## Demo order lifecycle

The customer demo supports adding products to a cart, entering a delivery address, and approving a local test payment. Successful checkout creates a persistent order, records a `TEST_PAID` payment marker, and deducts the purchased quantity from inventory.

Admins can advance orders through `PLACED → CONFIRMED → PACKED → DISPATCHED → DELIVERED`. Orders can be cancelled before packing; cancelling restores the reserved stock and marks the local test payment `TEST_REFUNDED`. Invalid or skipped status changes are rejected.

Customer order tracking, admin order fulfillment, the admin dashboard, and inventory refresh automatically every five seconds. Status changes and their timestamps are saved with the order and displayed in both portals.

This is a full local demo workflow, not a live payment or courier integration. No real money is charged and no physical parcel is dispatched; admins simulate the fulfillment steps.

## Product images

Every catalog item displays package artwork by default. Administrators can replace it with a product photo from **Admin → Medicines → Add medicine/Edit**. Uploaded JPG, PNG, WebP, or GIF files up to 2 MB are saved with the medicine record and returned in the customer catalog API.

## Validation

```powershell
mvn test
npm run build
```
