# GameHub – Gaming Platform Frontend

Premium Next.js frontend for the gaming tournament platform. Uses Firebase Auth, Tailwind CSS, and the NestJS backend API.

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Environment**
   - Copy `.env.local.example` to `.env.local`
   - Set `NEXT_PUBLIC_API_URL` to your NestJS backend (e.g. `http://localhost:3000`)

3. **Run**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3001](http://localhost:3001) (or the port shown).

## Features

- **Auth:** Login, register, logout via Firebase; ID token sent with every API request
- **Dashboard:** Wallet balance, stats, recent activity
- **Tournaments:** List, join; my tournaments; match room (room ID/password)
- **Wallet:** Balance, transaction history, deposit & withdraw links
- **Deposit:** UPI details + QR, upload payment screenshot (multipart)
- **Withdraw:** Amount + UPI ID form
- **Profile:** Update username, phone, UPI ID
- **Admin:** Dashboard, manage tournaments, approve deposits/withdrawals, adjust coins, ban users

## Tech

- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Firebase (Auth, optional FCM)
- Zustand (auth state), Axios (API), Sonner (toasts), Lucide Icons
