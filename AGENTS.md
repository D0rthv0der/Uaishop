<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# UaiShop - AI Agent Guidelines

Welcome, AI Agent! You are working on the **UaiShop** project. To maintain consistency and quality, you MUST follow these specific project guidelines at all times.

## 1. Project Concept
UaiShop is a web platform for buying and selling agricultural machinery (specifically tractors) focused on small and medium rural producers. The system functions as a management dashboard (Admin Panel).

## 2. Tech Stack
- **Framework:** Next.js 15+ (App Router strictly: `src/app`).
- **Database:** Prisma ORM with SQLite (`dev.db`).
- **Styling:** Tailwind CSS v4.
- **Icons:** `lucide-react` (DO NOT use Emojis or other icon libraries).

## 3. Architecture & Patterns
- **Server Actions:** All data mutations (Login, Register, CRUD) must be handled via Server Actions inside `src/app/actions/`. Do not create traditional API Routes (`/api/...`) unless strictly necessary for external webhooks.
- **Data Fetching:** Fetch data directly in Server Components (e.g., `page.tsx`) using `await prisma...`. 
- **Authentication:** Custom session logic inside `src/lib/auth.ts` using JWT/Cookies.
- **Hybrid Environment:** The project is executed on a headless Linux Server (via Tailscale IP) and edited on Windows via a mapped network drive (`Z:\`).
- **Git Workflow:** Use GitHub Flow for version control. Features must be developed in separate branches (e.g., `feature/nome-da-feature`) and merged into `main` via Pull Requests. Do not commit directly to `main` to ensure code review traceability for the evaluation board.

## 4. UI / UX Design Principles (CRITICAL)
- **Design Style:** "Agro-Modernist Dashboard". Clean, spacious, and highly professional.
- **Color Palette:** 
  - **Earth (Neutrals):** We use a customized `earth` scale instead of default `gray` or `slate`. `bg-earth-50` (#fafaf9) is the default page background.
  - **Primary (Greens):** The main color for buttons, logos, and accents. `primary-700` (#15803d), `primary-800`.
  - **Accent (Orange):** Used for warnings, specific details, or secondary calls to action. `accent-500` (#f59e0b).
- **Light Mode ONLY:** Do not use `dark:` Tailwind classes. Dark mode is explicitly disabled in `globals.css` to strictly match the Figma prototypes. The background MUST be light.
- **Layout Structure:** The main layout (`src/app/layout.tsx`) uses a sticky left Sidebar (`src/components/Sidebar.tsx`) and a main content area. There is **NO Footer** in the dashboard.
- **Authentication Layout:** Pages inside `/auth` (Login, Register) MUST NOT render the standard Sidebar. They use a "Premium Split-Screen Layout" with a high-quality fixed background image on the left and the interactive form on the right.
- **Logo:** The logo is an SVG rendered directly in the Sidebar (a "U" shaped like a shopping bag with two leaves) next to the text "UaiShop" (U and S capitalized, green text).

## 5. Coding Standards
- Write clean and strictly typed TypeScript.
- Use `pt-BR` (Brazilian Portuguese) for all user-facing texts, labels, and messages.
- Do not create dummy data arrays if Prisma can be used to query the database.
- Keep components small and reusable. Use `"use client"` only when React hooks (`useState`, `onClick`) are needed.
