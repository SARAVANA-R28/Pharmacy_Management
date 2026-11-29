# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Existing-stack specification: Java 25, Spring Boot 3.5.16, Spring Security, JWT, Spring Data JPA, Hibernate, Maven, React 18, TypeScript, Vite 5, custom CSS, H2 and MySQL configuration, and Razorpay TEST integration.

## Users

- Public visitors evaluating MediShop.
- Customers browsing medicines, managing carts and orders, and maintaining profiles.
- Administrators managing medicines, inventory, categories, stock, expiry, customers, orders, and reports.

## Product Purpose

MediShop is a pharmacy management and shopping system that provides real database-backed authentication, role-based administration, medicine catalog browsing, cart and checkout flows, order management, and demonstration-ready test accounts.

## Positioning

A single accessible pharmacy workspace that connects customer shopping and secure pharmacy operations in one MediShop system.

## Operating Context

The public website is the entry point. Visitors can explore demo access, log in, or register. Demo credentials authenticate through the Spring Boot API and direct users to role-specific experiences. Protected operations are enforced by backend authorization.

## Capabilities and Constraints

- BCrypt password storage.
- JWT authentication and `/api/auth/me` session validation.
- ADMIN and CUSTOMER role separation.
- Seeded demo accounts that are idempotent and database-backed.
- Persistent local H2 or MySQL configuration is required for durable demo data.
- Razorpay TEST payments must only be treated as successful after server-side verification.
- Customers cannot exceed stock, purchase expired medicines, or complete prescription-only checkout without required verification.
- Public deployment must disable or isolate shared demo administrator access.

## Brand Commitments

- MediShop name and healthcare-focused pharmacy identity.
- Premium green and white visual theme.
- Clear demo access for both administrator and customer roles.
- Professional, responsive login and registration experiences.

## Evidence on Hand

The supplied product brief is the source for requested capabilities and demo accounts. No existing source code or incumbent visual implementation was present in the target folder.

## Product Principles

- Demonstrate real authentication, never frontend-only login.
- Keep backend authorization as the security boundary.
- Preserve role separation across every route and API operation.
- Make demo access obvious and complete.
- Provide useful, recoverable feedback for loading and failure states.

## Accessibility & Inclusion

- Keyboard-visible controls and focus states.
- Clear labels, password visibility controls, and understandable validation errors.
- Responsive layouts for desktop and mobile.
