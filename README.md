# DineFlow React (Vercel-Ready Restaurant OS & Bluetooth POS)

A complete standalone **React + TypeScript + Vite + Tailwind CSS** edition of DineFlow ready for instant deployment on **Vercel**, with **native Web Bluetooth Cat Printer (`opuu/cat-printer`) + ESC/POS + Serial support**.

## Included Features
- **Landing Showcase** (`/`): Modern Liquid Glass header, playable arcade & KDS preview cards, quick launch links.
- **Zero-Reload POS Terminal** (`/pos`): Switch tables without reloading the page (keeps Bluetooth connected continuously), running table ticket editor (`+/-`/`cancel`), split tender settlement (`Cash / UPI / Card / Split`), unoccupy tables, and **automatic Bluetooth thermal bill printing**.
- **Kitchen Display System** (`/kitchen`): High-contrast dark mode KDS (`Pending → Preparing → Ready → Served`), Web Audio bell chimes, and 1-tap KOT Bluetooth printing.
- **Waiter Floor Station** (`/waiter`): Clickable dining floor grid, edit active table items, add items to running tables, resolve live guest waiter/water/bill requests.
- **Tables & Scannable QR Generator** (`/tables`): Generates real QR codes pointing to `/q/{tableCode}` with 1-click printable tent cards.
- **Guest QR Ordering & Wait-Time Arcade** (`/q/:tableId`): Mobile-first digital menu with Happy Hours promo banner, veg filter, waiter call bar, live kitchen tracker, and playable waiting arcade — synced across browser tabs in real time via `BroadcastChannel`.
- **Bills Ledger & Public Digital Invoices** (`/invoices`, `/invoice/:invoiceNumber`).
- **Menu, Smart Inventory & Settings** (`/menu`, `/inventory`, `/settings`).

## Publish to Vercel (Recommended)
Vercel serves your app over **HTTPS**, which unlocks Chrome & Edge **Web Bluetooth** on both Windows PCs and Android phones!

### Option 1: Vercel CLI
```bash
cd dineflow-react
npm install
npx vercel --prod
```

### Option 2: GitHub → Vercel Dashboard
1. Push `dineflow-react` to a GitHub repository.
2. Open **Vercel → Add New Project → Import Repository**.
3. Framework Preset is auto-detected as **Vite** (`vercel.json` is already included with SPA rewrites). Click **Deploy**.

## Connect Bluetooth Printer (`SC03h` / Cat Printer / ESC/POS)
1. Open the deployed `https://*.vercel.app/pos` URL in **Google Chrome** or **Microsoft Edge**.
2. Click **Connect Bluetooth Printer** (sidebar or top POS header).
3. Keep **Cat BLE (`SC03h, GB01, GT01`)** selected and click **Connect Cat Printer (Web Bluetooth)**.
4. Settle any order in POS—bills auto-print cleanly without reloading the page!
