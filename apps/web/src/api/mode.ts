// Which backend the app talks to, set by VITE_API in apps/web/.env.local:
//   VITE_API=live  -> the real BFF (sign-in, /api/me, logout). Needs the BFF on port 3000.
//   anything else  -> mock data only, no servers needed (the default).
export const LIVE = import.meta.env.VITE_API === 'live';
