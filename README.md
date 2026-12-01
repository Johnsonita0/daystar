# Daystar Connect Frontend

The React and Vite frontend for Daystar Connect.

## Development

```powershell
npm install
npm run dev
```

By default, the Vite development server proxies `/api` requests to
`http://127.0.0.1:3000`. Start the Daystar API separately. To use a deployed
API, set `VITE_API_BASE_URL` to its API base URL, such as
`https://api.example.com/api/v1`.

## Production build

```powershell
npm run build
npm run preview
```

The PWA manifest and service-worker source are kept in `src/pwa/`; the Vite
plugin serves and emits them at the root URLs required by browsers.

The supplied logo artwork is kept under `public/logo/` and used without
cropping or modification.
