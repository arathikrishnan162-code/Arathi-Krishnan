# MagalirMart Phase 1 — Supabase PostgreSQL Database Schema & Architecture

## Overview

MagalirMart uses **Supabase (PostgreSQL + Auth + Storage + Row Level Security)** paired with an **Express verification bridge** (`server.ts`). Secret credentials (`SUPABASE_SERVICE_ROLE_KEY`, `PRIMARY_ADMIN_EMAIL`) stay strictly on the server, while the React storefront uses only the public `VITE_SUPABASE_ANON_KEY`.

---

## Tables & Relationships

| Table | Purpose | Key Relationships | RLS Access Rule |
| :--- | :--- | :--- | :--- |
| `profiles` | Extends `auth.users` with role (`customer`, `seller`, `admin`) and active status | 1:1 with `auth.users.id` | Self or Admin `SELECT`; self cannot escalate `role` |
| `role_permissions` | Declarative role-to-capability lookup matrix | References `app_role` enum | Authenticated read-only |
| `customer_profiles` | Shopper language & newsletter preferences | 1:1 with `profiles.id` | Self or Admin only |
| `customer_addresses` | Indian delivery addresses (6-digit PIN validated) | N:1 with `profiles.id` | Self or Admin only |
| `seller_profiles` | Women entrepreneur / SHG profiles & verification status | 1:1 optional with `profiles.id` | Public reads `approved` sellers; owner edits non-status fields; Admin moderates |
| `categories` | 10 storefront departments & subcategories | Self-referencing `parent_id` | Public read; Admin write |
| `products` | Multi-vendor product catalog (INR pricing, specs, tags) | N:1 `seller_profiles`, N:1 `categories` | Public reads active approved products; Seller manages own; Admin manages all |
| `product_variants` | Optional size / drape / finish variants with SKU | N:1 `products` | Public read; owning Seller or Admin write |
| `inventory_items` | Real-time stock (`stock_qty`, `reserved_qty`, `low_stock_threshold`) | N:1 `products`, `seller_profiles`, optional `product_variants` | Public reads availability; owning Seller or Admin adjusts |
| `inventory_movements` | Immutable audit ledger of restocks, order reservations & adjustments | N:1 `inventory_items`, `profiles` | Owning Seller or Admin read |
| `orders` | Unified customer checkout orders with Indian address snapshot | N:1 `profiles` | Customer reads/creates own; Admin manages all |
| `order_items` | Multi-vendor line items routed per `seller_id` | N:1 `orders`, `products`, `seller_profiles` | Customer, owning Seller, or Admin read; Seller updates own `fulfillment_status` |
| `wishlist_items` | Persistent customer saved products | N:1 `profiles`, `products` | Customer own only |
| `product_reviews` | Shopper reviews (1–5 stars) | N:1 `products`, optional `profiles` | Public read; authenticated insert |

---

## Supabase Storage Buckets

1. **`product-images`** (public read): Product gallery images uploaded by approved `seller` or `admin` accounts.
2. **`seller-samples`** (private): Sample craft photos submitted during seller onboarding, readable only by the applicant and `admin`.

---

## Setup Checklist

1. Create a Supabase project and run `supabase/schema.sql`, followed by `supabase/seed.sql`, inside the **Supabase SQL Editor**.
2. Add the following keys to your environment / AI Studio **Secrets**:
   - `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` (public client config)
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (server-only private key)
   - `PRIMARY_ADMIN_EMAIL` (for example, `arathikrishnan162@gmail.com` — promoted automatically to `admin` on verified sign-in)
