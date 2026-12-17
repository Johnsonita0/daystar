# Daystar Connect Frontend

The React and Vite frontend for Daystar Connect.

The public parish landing page is served at `/`. Members sign in at
`/app/signin`; the protected workspace opens at `/app/`, while administrator
access remains available at `/admin`. The landing page includes five rotating
faith reflections and a photo gallery with detail dialogs.

## Development

```powershell
npm install
npm run dev
```

The Vite development server runs on port `5174` and proxies `/api` requests to
`http://127.0.0.1:3000`. Start the Daystar API separately. To use a deployed
API, set `VITE_API_BASE_URL` to its API base URL, such as
`https://api.example.com/api/v1`.

## Production build

```powershell
npm run build
npm run preview
```

## Playground and production releases

Push changes to the `playground` branch to test a Vercel Preview deployment at
the stable URL [daystar-git-playground-pazthrivingtribe.vercel.app](https://daystar-git-playground-pazthrivingtribe.vercel.app).
Each push builds a Preview and updates this branch alias.
The Vercel project is connected to this GitHub repository, and the production
branch remains `main`. Once a playground change is tested and approved, merge
it into `main` to deploy it to the live parish domain.
Do not run `vercel --prod` from `playground`; use the preview deployment for
testing and merge approved changes into `main` for production.

The playground's `VITE_API_BASE_URL` Preview variable mirrors Production. The
frontend's `/api/v1` routes also reach the production backend, so write
operations made while testing can change live data. Avoid creating or editing
real member records from the playground.

The PWA manifest and service-worker source are kept in `src/pwa/`; the Vite
plugin serves and emits them at the root URLs required by browsers.

`/register` is an application-only route. The parish administrator reviews
applications and creates accounts; applicants do not receive access until an
administrator activates their account.

Member and worker select controls use the app's searchable selector rather
than the browser's native select menu. Members can manage their profile photo
and private photo gallery from **My Profile**, browse parish service photos,
save favorites, and view saved photos in the dashboard carousel.

All photo, sermon-media, and CSV file uploads use drag-and-drop controls with
file previews before submission.

The admin **Members** area can copy the application link and import up to 50
members from a CSV template. Successful imports provide temporary passwords
in a downloadable CSV; share these credentials privately.

Application success and error messages use dismissible toasts. The notification
bell keeps recent notices in a modal; selecting a notice opens the related
workspace page. Browser online/offline changes are also announced.
The signed-in workspace refresh control reloads the current view, while the
live-update indicator shows whether connected clients can receive database
change notifications.
**Community** includes Birthday Discussion and private chats for each department
and assigned Men, Women, and Teenagers & Youth groups. Department membership
controls department-room access; administrators manage interest-group access.

The guest PWA caches Bible catalogs and chapters as they are read, plus
published devotionals, Sunday School lessons, and their images. Signed-in Bible
notes are kept in profile-scoped browser storage while offline and are retried
when the connection returns. Member and worker ID cards can be printed or saved
as a 54 × 86 mm PDF from **ID Card**. Cards show a six-character reference,
membership date, worker department assignments, and a QR code.

Unknown routes show the illustrated 404 page. Offline navigation offers guest
links to Bible chapters and devotionals already cached on the device.

The supplied logo artwork is kept under `public/logo/` and is used in the ID
card preview and downloadable PDF.
