# Yornee Admin Panel

React admin panel template for Yornee. Built with Vite, TypeScript, shadcn/ui, and TanStack Query.

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_APP_FLAVOR=staging` or `VITE_APP_FLAVOR=prod` in `.env` (mirrors Flutter `FLUTTER_APP_FLAVOR`):

| Flavor | API base URL |
|--------|----------------|
| `staging` (default) | `https://staging.yornee.ca/api/v1` |
| `prod` | `https://api.yornee.com/api/v1` |

Optional: override with `VITE_API_BASE_URL` for local backends.

Auth is **on by default**. Set `VITE_ENABLE_AUTH=false` only to skip login during UI-only development.

## Project structure

```
src/
├── components/       # Layout + shadcn/ui components
├── config/           # Navigation config (add new sidebar items here)
├── contexts/         # Auth context
├── lib/
│   ├── api.ts        # API client (fetch wrapper, 401 refresh retry)
│   ├── auth.ts       # Admin login, logout, session restore
│   └── session.ts    # Access/refresh token storage (mirrors Flutter SessionRefresher)
├── pages/            # Route pages
└── types/            # Shared TypeScript types
```

## Adding a new page

1. Create the page in `src/pages/admin/`
2. Add a route in `src/App.tsx`
3. Add a nav item in `src/config/navigation.ts`
4. Fetch data using `apiRequest()` from `src/lib/api.ts`

## Auth API endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/admin/login` | Body: `{ email, password }` → session tokens |
| POST | `/auth/refresh` | Body: `{ refreshToken }` → new session tokens |
| POST | `/auth/logout` | Invalidates session (Bearer token required) |
| GET | `/admin/dashboard/stats` | Dashboard statistics |
| GET | `/admin/users` | Paginated user list |
| GET | `/admin/trips` | Paginated group list |
| GET | `/admin/trips/{id}` | Group detail with members |
| GET | `/admin/trips/{id}/messages` | Group chat plus private Yori threads |
| GET | `/admin/trips/{id}/itinerary` | Day-by-day itinerary |
| GET | `/admin/trips/{id}/expenses` | Shared expenses (`viewCurrency` optional) |
| GET | `/admin/trips/{id}/travel` | Flight and hotel searches for that group |
| GET | `/admin/bookings` | Paginated bookings across groups |
| DELETE | `/admin/trips/{tripId}/members/{userId}` | Remove a member (204) |
| DELETE | `/admin/trips/{id}` | Permanently delete a group (204) |
| GET | `/admin/trips/{tripId}/ai-responses` | Yori text replies only |
| GET | `/admin/trips/{tripId}/ai-responses/{id}` | Single Yori reply detail |

## Scripts

- `npm run dev` — Start dev server (port 8080)
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm test` — Run tests
