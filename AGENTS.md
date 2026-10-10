<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# UaiShop - AI Agent Guidelines

Welcome, AI Agent! You are working on the **UaiShop** project. To maintain consistency and quality, you MUST follow these specific project guidelines at all times.

## 1. Project Concept
UaiShop is a web platform for buying and selling agricultural machinery (specifically tractors) focused on small and medium rural producers. The system functions as a management dashboard (Admin Panel).

## 2. Tech Stack
- **Framework:** Next.js 15+ (App Router strictly: `src/app`).
- **Database:** Prisma ORM with PostgreSQL (`DATABASE_URL` in `.env`).
- **Styling:** Tailwind CSS v4.
- **Icons:** `lucide-react` (DO NOT use Emojis or other icon libraries).

## 3. Architecture & Patterns
- **Server Actions:** All data mutations (Login, Register, CRUD) must be handled via Server Actions inside `src/app/actions/`. Do not create traditional API Routes (`/api/...`) unless strictly necessary for external webhooks.
- **Data Fetching:** Fetch data directly in Server Components (e.g., `page.tsx`) using `await prisma...`. 
- **Authentication:** Custom session logic inside `src/lib/auth.ts` using JWT/Cookies.

## 4. UI / UX Design Principles (CRITICAL)
- **Design Style:** Marketplace on the public storefront (header + listing, inspired by classifieds sites). Logged-in pages use the same storefront chrome.
- **Color Palette:** 
  - **Earth (Neutrals):** We use a customized `earth` scale instead of default `gray` or `slate`. `bg-earth-50` (#fafaf9) is the default page background.
  - **Primary (Greens):** The main color for buttons, logos, and accents. `primary-700` (#15803d), `primary-800`.
  - **Accent (Orange):** Used for warnings, specific details, or secondary calls to action. `accent-500` (#f59e0b).
- **Light Mode ONLY:** Do not use `dark:` Tailwind classes. Dark mode is explicitly disabled in `globals.css` to strictly match the Figma prototypes. The background MUST be light.
- **Layout Structure:** `AppChrome` chooses the chrome by route. Auth pages have no chrome. Every other page, including the administrator (`/admin/marcas` and `/admin/modelos`), uses `SiteHeader` + `SiteFooter`. The administrator only sees those two pages.
- **Logo:** The logo is an SVG in `src/components/LogoMark.tsx` (a "U" shaped like a shopping bag with two leaves) next to the text "UaiShop" (U and S capitalized, green text).

## 5. Coding Standards
- Write clean and strictly typed TypeScript.
- Use `pt-BR` (Brazilian Portuguese) for all user-facing texts, labels, and messages.
- Do not create dummy data arrays if Prisma can be used to query the database.
- Keep components small and reusable. Use `"use client"` only when React hooks (`useState`, `onClick`) are needed.
