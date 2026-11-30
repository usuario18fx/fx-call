# expo

A small starter for a mobile app with a backend: **FastAPI with MongoDB**
behind an **Expo + expo-router** app in strict TypeScript. The app runs as a
web preview in the browser, in Expo Go on a phone, and as a native build.
Nothing app-specific is built yet; it is a skeleton to build on.

Versions are not written down here. Every package is at whatever
`package.json` pins; open that file only when a version actually matters.

## Layout

```
expo/
  backend/   FastAPI + motor (async MongoDB) + Pydantic v2 — python, /root/.venv
  frontend/  Expo + expo-router (file-based routes under app/)
  memory/    test_credentials.md — logins the testing subagent reads
  tests/     backend pytest package
```

## Running

Supervisor runs everything in the pod (see "Pod conventions"). By hand, from
two terminals:

```bash
cd backend && uvicorn server:app --host 0.0.0.0 --port 8001 --reload   # http://localhost:8001
cd frontend && yarn expo start --port 3000                             # web preview + Expo Go QR
```

## How the app reaches the backend

Every backend route lives under `/api`, because the backend mounts one
`APIRouter(prefix="/api")`. The public preview URL sits in front of both
servers: `/api/*` is forwarded to the backend on `8001`, everything else to
Metro on `3000`.

The app reads that URL from `EXPO_PUBLIC_BACKEND_URL` in its `.env` (filled in
by the platform) and calls `EXPO_PUBLIC_BACKEND_URL + "/api/..."`. The URL has
to be absolute because the same bundle runs on a phone in Expo Go, where a
relative `/api` has nothing to reach. So: never `localhost`, never a port,
never a relative path. Only `EXPO_PUBLIC_*` names are visible to the app, and
Metro bakes their values in at bundle time, so a `.env` change takes effect
only after you restart the Metro program (`expo`).

## Backend

FastAPI, async throughout. The venv is `/root/.venv` (`python` on PATH);
dependencies come from `backend/requirements.txt`.

- **Entry point.** `backend/server.py` creates `app`, creates
  `api_router = APIRouter(prefix="/api")`, registers routes **on the router**,
  then calls `app.include_router(api_router)`. CORS is open. Never attach a
  route to `app` directly; it lands outside `/api` and the phone cannot reach
  it.
- **The route pattern.** Copy the `status` route: a Pydantic model for the
  body and one for the response (`StatusCheckCreate`, `StatusCheck`), an
  `async def` handler decorated with
  `@api_router.post("/status", response_model=StatusCheck)`, and an awaited
  motor call inside. FastAPI validates the body before your handler runs; a bad
  body gets an automatic `422` with `{"detail": [...]}`.
- **Growing.** When `server.py` gets crowded, move models to `backend/models/`
  and routes to `backend/routers/`, one module per resource, each exporting an
  `APIRouter` that `server.py` mounts with `api_router.include_router(...)`.
- **MongoDB.** `server.py` creates `client = AsyncIOMotorClient(MONGO_URL)` and
  `db = client[DB_NAME]`; routers import `db` from there (or from
  `backend/lib/db.py` once you split files). Collections are attributes:
  `await db.status_checks.find({}, {"_id": 0}).sort("timestamp", -1).limit(limit).to_list(limit)`.
  Every query's index goes in `INDEXES` next to `db`. Motor connects
  lazily, so importing `server` never waits on Mongo.
- **Ids.** Documents use a string `id` from `uuid4`, not `ObjectId`, which
  cannot be turned into JSON. Keep the `uuid4` default-factory pattern and
  leave `_id` out of every response.
- **Config.** `backend/.env` holds `MONGO_URL` and `DB_NAME`, loaded with
  `python-dotenv`. Mongo runs in the pod, so `MONGO_URL` is `localhost`. Add
  new secrets here and read them with `os.environ`.
- **Dates.** Store aware UTC (`datetime.now(timezone.utc)`, never `utcnow()`);
  motor returns datetimes without a timezone, so attach one before comparing.
- **Quick check.** `cd /app/backend && python -c 'import server'` catches
  syntax and import errors without waiting for the supervisor log.

## Frontend

- The app is built with Expo, React Native and React, written in strict
  TypeScript. The version is as per mentioned in `package.json`. Check there
  if it matters. Metro, the dev server, listens on port `3000` and
  does two jobs at once: it serves the web preview you see in the browser, and
  it serves the manifest that Expo Go downloads when a phone scans the QR
  code. The import alias `@/*` points at the root of the app folder, so
  `@/src/theme` means `frontend/src/theme.ts`.
- **Routing** is expo-router, file-based: every file under `app/` is a screen
  (`app/profile/settings.tsx` is `/profile/settings`), `_layout.tsx` files
  define navigators, typed routes are on. Non-screen code (components, hooks,
  the API module, utilities) goes under `src/`. `app/index.tsx` is a
  placeholder; replace it.
- **Root layout.** `app/_layout.tsx` wraps the app in `ErrorBoundary` →
  `QueryClientProvider` → `KeyboardProvider` → `<Stack>`. Keep those when you
  rewrite it; add your route groups and login gating inside the `Stack`.
- **Theme.** `src/theme.ts` holds the color tokens (keys match the `color`
  block of `/app/design_guidelines.json`), `useTheme()` and `makeStyles()`.
  Every color in a `.tsx` file comes from it; see `TEMPLATE.md` §5.
- **Storage.** `import { storage } from "@/src/utils/storage"`: `getItem`,
  `setItem`, `removeItem` for ordinary data; `secureGet`, `secureSet`,
  `secureRemove` for tokens. Never import AsyncStorage, SecureStore, MMKV or
  `expo-sqlite/kv-store` directly.
- **Uploads.** `import { uploadForm } from "@/src/utils/upload"` for every
  file upload: `uploadForm(url, { fields, files: { image: { uri, name, mimeType } } })`.
  Never append `{ uri, name, type }` to a `FormData` yourself and never set
  `Content-Type`; that passes in the web preview and throws
  `Unsupported FormDataPart implementation` on a phone (see `TEMPLATE.md` §9).
- **Data.** TanStack Query is wired (`src/query-client.ts`, provider in the
  root layout). Use `useQuery` and `useMutation` against one typed API module
  (`src/api.ts`, see `TEMPLATE.md` §4), not fetch inside `useEffect`. Nothing
  generates types across the Python boundary: write a TypeScript interface
  mirroring each Pydantic model and change both in the same edit.
- **Error boundary.** `src/components/error-boundary.tsx` is mounted once at
  the root; a render crash shows a reload screen instead of a blank app. Do not
  add more.
- **testIDs.** `constants/testIds/` is the registry (`auth.js` ships); one file
  per feature, re-exported from `index.js`. React Native uses `testID`, with
  kebab-case values by role.
- **`app.json`** is yours: name, slug, scheme, icon/splash, plugins,
  permissions. `ios.bundleIdentifier` and `android.package` are set by the
  platform; leave them unless the user asks.
- **Packages.** `yarn expo install <package>` for SDK-matched versions. Never
  npm; avoid plain `yarn add` for Expo/RN packages. The `preinstall` guard
  refuses `expo-av`, `expo-barcode-scanner`, `expo-background-fetch` and
  `expo-file-system/legacy`.

## TypeScript

`tsconfig.json` extends `expo/tsconfig.base` with `strict: true`. In the pod:

```bash
cd /app/frontend && yarn tsc --noEmit
```

Metro only transpiles, so this is the only place type errors show up. Lint
with `yarn lint` from the same directory (`expo lint`).

## When the build is complete (tier 1)

Run three checks once, in the same turn: a curl smoke over the key `/api`
endpoints through `EXPO_PUBLIC_BACKEND_URL` (status plus one field, and one
request that should fail); `yarn tsc --noEmit` from the app dir; and one
happy-path walk through the core journey on the web preview at a phone
viewport. All clean → restart Metro and finish. Any failure is a real bug: fix
it, re-run that check, then hand over to the testing subagent. No typecheck,
lint or smoke passes while still building; tier 1 runs exactly once.

## Testing

**Backend (pytest).** Specs in `tests/` at the template root as `test_*.py`.
The ini lives in `backend/`, so pass it explicitly or its settings are skipped:

```bash
cd /app && pytest -c backend/pytest.ini tests
```

`backend/pytest.ini` sets `addopts = -n 2 --dist loadscope`, so tests already
run in parallel; do not pass your own `-n`. Serial is `-n 0`, never
`-p no:xdist` (it errors, because `addopts` still passes `-n`). Tests hit the
live uvicorn process on `8001`, the same app the preview shows.

**Frontend (web preview).** The testing subagent drives `http://localhost:3000`
with Playwright at a phone viewport and writes
`/app/test_reports/iteration_N.json`. It cannot open Expo Go, so native-only
chrome (native tabs, SF Symbols, permission prompts) is checked by following
`TEMPLATE.md` §6 to §8, not by screenshot. Give it every login through
`memory/test_credentials.md`.

## Pod conventions

In the Emergent pod this template runs under supervisord; these override the
local-run notes above.

- Programs: `expo` (Metro, `/app/frontend`), `backend` (uvicorn,
  `/app/backend`), `mongodb`. After changing
  `.env` or `app.json`, or installing a dependency, restart and wait:

  ```bash
  sudo supervisorctl restart expo backend
  for i in $(seq 60); do curl -sf http://localhost:8001/api/ >/dev/null && break; sleep 1; done
  for i in $(seq 90); do curl -s -m 2 http://localhost:3000/status | grep -q 'packager-status:running' && break; sleep 2; done
  ```

- Status only after a restart you triggered: `sudo supervisorctl status expo
  backend`. Logs: `/var/log/supervisor/expo.err.log`,
  `expo.out.log`, `backend.err.log`, `backend.out.log`.
- In a browser, open the preview URL. On a phone,
  scan the Expo Go QR code. The backend answers on `8001` directly, or through
  the preview URL under `/api`.
- Mongo runs in the pod (`mongod --bind_ip_all`); `MONGO_URL` is `localhost`.
- Both servers reload on code edits (Fast Refresh, uvicorn `--reload`), so
  normal iteration needs no restart. You still restart after `.env`,
  `app.json` or package changes, and always restart Metro before handing the
  preview back to the user.
- Protected, never edit (relative to the app dir): `metro.config.js`,
  `scripts/**`, `tsconfig.json`, `eslint.config.js`, the platform keys in
  `.env`, and `backend/pytest.ini`. Never create `eas.json`.

## Sound effects & haptics (fx-call)

`fx-call` ships a small cross-platform feedback module at `frontend/src/feedback`:

- **Sound** — synthesized UI tones. Web uses the browser **Web Audio API**
  (no assets, no extra deps). Native uses **`expo-audio`**: each tone recipe is
  rendered to a cached WAV and played. Install the native deps once:
  `cd frontend && yarn expo install expo-audio expo-file-system`.
- **Vibration** — `expo-haptics` on devices (already a dependency) plus the Web
  Vibration API on supporting browsers.
- **Toggles** — persistent Sound / Vibration switches live in Account → Settings
  and the call top bar, using one shared preference store (`fx_feedback`).
  Preferences are loaded at app startup, before any feedback is played.

Call `feedback("join" | "leave" | "connect" | "reconnecting" | "messageIn" |
"messageOut" | "toggleOn" | "toggleOff" | "tap" | "warning" | "error" |
"success" | "security")` from any handler; it plays the tone and fires the
matching haptic. Recipes are defined in `recipes.ts`.


## Required capture policy

- Screen sharing is not an FX CALL feature. Server-issued LiveKit tokens allow
  camera and microphone only; clients reject screen-share tracks.
- Native capture protection is requested by the root layout for the entire app,
  including call, host dashboard and Account. The call screen does not own or
  release that protection when navigating to another screen.
- `RoomSettings.capture_protection` is fixed to `true`; create/update requests
  explicitly passing `false` are rejected by Pydantic. Old room documents do not
  switch off app-wide protection; saving their settings writes `true`.
- Android uses FLAG_SECURE when available; iOS uses expo-screen-capture prevention.
  Capture blocking depends on OS/device support. The UI says protection is
  **requested**, not verified. Unsupported/failed protection must not be presented
  as guaranteed. Detection signals are separate and may arrive after a capture.
- Browsers cannot reliably prevent or detect OS screenshots/recording. External
  cameras cannot be prevented on any platform. No absolute anti-recording claim
  is made, and no fake security events are generated.

## Interaction states

`interaction` in `src/theme.ts`: enabled `1`, inactive `0.6`, disabled `0.4`.
Off toggles remain interactive; disabled controls are not. Microphone/camera use
actual on/off values, not inverted warning states. Destructive leave-call controls
remain prominent. Shared switches and host filter chips use the same tokens.
Classic tab icons use inactive opacity; iOS NativeTabs retain OS-managed styling.

## Verification status

Source-level regression checks cover control opacity, feedback preference sharing,
persistence failure, and the mandatory capture-policy schema. They do not replace
full Expo type-check/build or Android/iOS device tests. Native sound dependencies
still need the SDK-matched installation above before building for devices.


## Web attention consent (not capture detection)

The first client-reported pointer/focus departure shows a yellow pulsing border
and a Spanish consent dialog: “¿Aceptas que otros puedan compartir lo que aparece
en esta videollamada?”. The introduction is not a strike. No camera/audio is paused
or blacked out for an attention warning.

- Closed lock: count three **subsequent distinct excursions**. Yellow border and
  neutral “outside call area, not proof of capture” notices are visible to the
  participant and peers. The third changes the border to purple, marks the
  participant pending on the server, requests LiveKit permission revocation and
  disconnection, and unmounts the active call/media engine.
- Open lock: stop attention notices and automatic waiting-room transfer for that
  participant. This does not grant permission on behalf of others, enable screen
  sharing, disable native capture protection, or alter genuine OS capture events.
- No choice: the first introduction and border are informational only. There is
  no implicit consent or punitive counting until the user chooses the closed lock.
- Reopening the dialog/toggling the lock does not erase prior strikes. Host
  readmission resets the counter. Guests await host approval; a host sent to
  waiting can return via their authenticated host dashboard.
- `backend/attention_policy.py` is the pure transition logic. `/attention` uses
  authenticated participant credentials and revision-based atomic updates, separate
  from `/security-events`. Browser events remain **client-reported and bypassable**;
  this is a presence UX rule, not a secure anti-recording mechanism.
- Browser listeners deduplicate cursor exit, window blur and tab hiding into one
  excursion. Touch pointer movement is not a mouse exit. Modal consent interaction
  suspends monitoring. Reduced-motion preferences disable border animation.

Regression commands (no live services required):

```bash
python -m unittest discover -s tests -p 'test_*policy.py'
cd frontend
node tests/interaction-feedback.cjs
node tests/attention-monitor.cjs
```

The tests use a fake participant store/DOM. A real multi-client LiveKit session,
full Expo type-check/build, browser permission prompts and Android/iOS device tests
are still required before production. The room/camera policy and per-viewer
permissions described below are implemented in source, with isolated regression tests.


## Room/camera policy

- New rooms choose `private` (default, including legacy rooms) or `public`.
  Public means a link-based meeting with existing admission/identity rules, not
  a public broadcast or discovery directory. The kind is fixed when created.
- Maximum **25 simultaneous media participants, host included**, enforced through
  an atomic Mongo room seat reservation and LiveKit room max-participant setting.
  A full room reports an error rather than silently exceeding capacity. Explicit
  leaves, removals and waiting transfers release seats; abandoned connections are
  reconciled against LiveKit after a short connection grace period.
- In a private room, **guests only** need a camera. The host is exempt. Guests
  preflight camera permission before requesting a media token. Initial guest
  tokens can publish camera only and cannot subscribe; the server verifies a real
  unmuted LiveKit camera publication before enabling incoming media/microphone.
  A published camera track is not proof of a real face or uncensored imagery.
- Guests can **pause**, not permanently disable, the camera. Each pause gets a
  persisted server deadline of 180 seconds. Duplicate requests/reconnects cannot
  extend it. A verified resume before expiry clears it; another pause gets a new
  180-second budget. At/after expiry the server moves the guest to pending,
  revokes media permissions and disconnects them. Host approval is required again.
- The server policy task runs independently of the client's clock or JavaScript
  timer, checking actual LiveKit tracks approximately every 2 seconds (plus
  service/network processing time). It recovers deadlines after process restart.
  An unannounced camera loss starts the same pause policy. A never-published camera
  has only a short setup grace, not a free three-minute audio-only session.
- The client timer is informational, adjusted against `/me.server_time`, and also
  requests server deadline verification at zero. It does not make admission or
  penalty decisions. Native OS/capture policy and the attention lock remain separate.

## Selective camera audience in public rooms

`Audiencia de mi cámara` lists admitted peers. A sender can hide their camera from
one peer or show it again, while keeping microphone audio available. Choices are
stored per sender/room and loaded on reconnect. The publisher uses LiveKit's
`setTrackSubscriptionPermissions(false, ...)`: denied viewers receive microphone
track permissions only, not camera permissions. Public publishers start default-deny
before connecting and update allowances on participant/track changes, so this is
not a CSS-only tile hide. It cannot retract frames/content already received and
still needs a real two-client media test; a UI toggle is not proof of delivery.

## Final validation / deployment blockers

- 32 isolated Python tests passed: mandatory capture schema, attention state and
  route behavior, private/public exemptions, 180-second boundaries, duplicate
  pauses, 25-seat reservation and real enforcement functions using fake Mongo/
  LiveKit services. Browser-source simulations cover attention listener cleanup/
  deduplication and per-viewer permissions; all 60 TS/TSX source files parse.
- LiveKit Python request schemas were checked against `livekit-api==2.0.1` in an
  isolated validation environment; publisher permission fields were checked against
  `livekit-client==2.25.0`. These checks are **not** live integration tests.
- `yarn install --frozen-lockfile --non-interactive` could not run: the checkout's
  protected `scripts/cmd-guard.js` lacks execute permission (exit 126). No protected
  scripts/configuration were edited or guards bypassed. The environment owner must
  restore the executable permission before normal dependency installation.
- After that repair: install frontend dependencies normally, then run
  `yarn expo install expo-audio expo-file-system`, a full TypeScript check, Expo
  web/native builds, and live multi-client media tests. Audio native dependencies
  are not yet recorded/installed in this checkout.
- Validate: guest refuses camera; host camera off; pause/resume before 180s; timeout
  with backgrounded/closed tab; restart API during a pause; 26 concurrent join
  attempts; hide/show camera between two public-room clients including reconnect
  and new microphone tracks; genuine capture behavior on Android/iOS.
- No commit, push, production deployment or real-device certification has been done.

Additional regression command: `cd frontend && node tests/camera-audience.cjs`.


## Separate public studio / private lobby experiences

`app/host/[id].tsx` now branches on the persisted `room.kind` before displaying
management UI. Public rooms open `PublicStudio`; private/legacy rooms open
`PrivateRoomOverview`. The former shared admin grid is now a secondary
“Administración y seguridad” modal: participants, waiting requests, genuine capture
alerts, invitations, settings and end-for-everyone remain accessible.

- Public: dark navy/teal camera stage, explicit local-only camera permission,
  on/off, facing, stop, portrait/landscape **preview** framing, and microphone
  preference for entry. Audience counts come from synchronized participant state;
  there are no demo viewers, fake durations or fake “broadcast connected” badges.
  Entering navigates to the real LiveKit call only when the server is configured
  and a host credential is ready. No external broadcast/RTMP feature was added.
- Camera previews stop on router blur even if the previous route remains mounted.
  A permission result arriving after blur must not reopen the camera in background.
  Preview framing is not a recording or a promise of an outgoing broadcast format.
- Private creation: branded guest waiting-room preview, group/video policy,
  invitation presets (15m/1h/24h/7d), approval defaults and host camera-off preference.
  No audio-only/private-guest camera-off setting is offered because it would
  contradict the mandatory guest camera / three-minute pause policy.
- Room creation saves `invite_defaults`; the invitation form uses those saved
  defaults. The invitation API now genuinely accepts and computes 15-minute expiry.
  Presets do not mint a link until the host generates one.
- The host's camera/microphone entry choices are passed to the call engine;
  `cameraRequired || startCamera` ensures guest URL parameters cannot bypass camera
  enforcement. The public studio's microphone control is an entry preference,
  not an always-running local microphone capture.
- Guest waiting uses the same branded lobby rather than a remote stock image.
  It displays the real room title/host, never a fabricated number of other guests.

Additional checks:

```bash
python -m unittest discover -s tests -p 'test_room_experience.py'
cd frontend && node tests/room-experience.cjs
```

Latest validation: 32 isolated Python tests plus the TS/TSX parse and component-tree/
source regression suites passed. These are **not** full Expo builds, visual browser
screenshots or real-device camera tests. The protected preinstall executable-bit
blocker described above still prevents full app dependency installation here.
Frontend and backend must both be updated/restarted to see the new experience and
use the new invitation presets. No production deployment or push has been done.


## Crown login panel

`/auth/login` now uses `CrownAuthShell`: an offline bundled blue-metal ornamental
plaque, the existing FX CALL logo, serif brand/title, dark accessible live inputs,
a beveled gradient submit button and Spanish labels. Artwork contains no form text
or controls; actual inputs sit above it. Layout scrolls with the keyboard, expands
for 2FA/errors, and does not depend on externally hosted login background images.
Password visibility, autofill hints, keyboard progression, busy state and error
announcements are supported. The existing `useAuth().login` API is unchanged.

Login flows preserved: email/password, TOTP challenge and retry, unverified-email
routing, forgot-password and registration links, invitation return paths. A request
lock prevents rapid duplicate submits, and `finally` releases it after failures.
`authNavigation.ts` limits the post-login destination to internal paths.

Regression: `cd frontend && node tests/crown-login.cjs`.
All five frontend isolated suites and 32 Python tests pass; 60 TS/TSX files parse.
The standalone HTML login preview delivered alongside the source is explicitly a
visual demo: it neither authenticates nor sends/stores credentials. It does not
replace testing the actual Expo screen. Browser screenshot automation could not
start here because Chromium's required OS library `libnspr4.so` is missing.
The full-app installation/type-check/native-device blockers remain as documented.

## Minimal Meeting dashboard

MEETING now opens on three non-interactive horizontal summary cards: active private
rooms, active public rooms, and pending requests across active owned rooms. Each
card contains a title and one live API-derived datum. Loading and disconnected
states do not masquerade as zero counts. The accessible hamburger button opens
Create room / Join with link / My rooms; selecting a panel mounts only that panel.
Closing it returns to the summaries, while local draft settings are retained.
The existing room creation, expiry, approval, media defaults and host/invitation
routes remain unchanged. No camera preview mounts on the initial dashboard.

Regression: `cd frontend && node tests/meeting-dashboard.cjs`.
Latest validation: six isolated frontend suites, syntax parsing of 60 TS/TSX files,
and 32 Python tests. Full Expo type-check/build and on-device checks remain pending.
The follow-up ROOM navigation implementation is documented below. User-to-user
multimedia/album sharing and access expiration are still pending.


## ROOM / MEETING / ACCOUNT navigation

The bottom bar uses three classic JS tabs on web, Android and iOS, including iOS26+,
so ROOM has the same long-press contract everywhere. Native iOS Liquid Glass tabs
are intentionally not used for this navigation. Tab order is ROOM, MEETING, ACCOUNT.
A normal ROOM tap resets its destination to the 1:1 preview. Long-press opens a
bottom selector for 1:1, Public waiting, and Multimedia. An in-screen Options
button provides an equivalent accessible/desktop fallback. Login, email verification
and the authenticated root default to ROOM; explicit invitation return paths survive.

The 1:1 preview reuses the existing explicit-permission camera stage, starts with
camera and mic off, and releases its camera on blur/unmount/mode changes. Creating
the direct room uses the existing /rooms API with capacity=2 and private admission,
then opens invitation management. No room or media connection is created merely
by opening ROOM. Rapid duplicate create presses are locked out. If an old backend
ignores capacity=2, the frontend reports the mismatch and does not enter a fake 1:1
call; the accidentally created legacy room can be reviewed in MEETING.

Backend RoomIn accepts only capacities 2 or 25, defaulting to 25. The room stores
max_participants; atomic seat reservation and LiveKit room creation both use the
room limit, including the host. Existing rooms keep 25 seats. Private guest camera
and 180-second per-pause rules are unchanged; hosts remain exempt.

Public opens the pending queues of active public rooms owned by the signed-in user,
not the public camera studio and not a call. Existing host-authorized dashboard and
moderation endpoints supply real participants/admit/reject actions. Error states
hide stale moderation rows. Each room links directly to its waiting-management
panel. No public room is created as a side-effect of selecting the option.

Multimedia is an explicitly labeled, unconnected destination with category tabs.
Uploads, recipients, albums, video projection and access expiry are NOT implemented;
no demo items, fake owners or apparently successful uploads are shown.

Regression: `cd frontend && node tests/room-navigation.cjs`.
Latest validation: seven isolated frontend suites, syntax parsing of 64 TS/TSX files,
and 35 Python tests. These are NOT a full semantic type-check, native build,
LiveKit/Mongo integration test or real-device long-press/camera certification.
Frontend AND its actual backend service must be updated and restarted for 1:1 limits.
No production push/deployment was performed. This update adds no dependencies.


## Account journey and shared metal-plaque design

All four auth routes use CrownAuthShell/Field/Submit and the same offline plaque.
MetalPanel also skins the Meeting summaries (violet, teal, amber), room-name dialog,
welcome and password-confirmation dialogs, and categorized Account sections.
Meeting summaries still contain exactly a title and one real datum, without controls.
Registration uses optional unique lowercase username, mandatory email and one password
(10–128 chars). Login accepts username or email. Moving to registration carries only
a syntactically valid email and clears the login password; no passwords are put in
navigation params/storage. The crown's progressive diamonds are syntax-only feedback,
not account-existence/email-ownership verification; reduced-motion preference is honored.

Server-side email-code verification remains required. First/incomplete-profile login
and email verification show a short three-area welcome and go to Account/Profile.
Profile includes display name, optional username and bio, read-only email, and clearly
labels albums as not yet available. Save opens a password confirmation modal; PATCH
/auth/me rate-limits and verifies current_password before any changes, then persists
profile_completed. Passwords are never profile attributes. Account sections separate
Profile, Preferences, Security, Devices and Privacy. Existing 2FA/session controls remain.
Query caches are cleared on session acceptance/logout/auth loss to avoid cross-account
stale information; sessions are additionally keyed by account ID.

The backend maintains a partial unique username index, awaited before startup completes.
Existing users without usernames keep email login; they can set a username from Profile.
Registration/profile writes catch concurrent DuplicateKeyError. No database is deleted.

Recovery accepts username or email and sends to the actual registered email. The initial
response remains generic to prevent mapping usernames to private email addresses. Only
after a correct email code does /auth/recovery/verify return the masked email and a
five-minute, single-use reset grant. Only its hash is persisted, using the existing
challenges TTL. The client keeps the raw grant only in component memory. Password reset
revokes sessions. Legacy email+code reset remains supported. Thus the requested masked
email appears AFTER ownership proof, not on unauthenticated username lookup.

### HTML returned instead of API JSON

api.ts no longer blindly JSON.parse's every response. Missing backend configuration
fails before fetching; a trailing /api isn't duplicated; HTML/invalid/empty responses
get actionable ApiError messages. There is no credential retry against guessed hosts
or the frontend origin. This does NOT repair a wrong deployment URL/proxy by itself.

`py diagnosticar_fxcall.py` (or `python diagnosticar_fxcall.py`) is a read-only helper.
It reads ONLY EXPO_PUBLIC_BACKEND_URL from relevant env files/process environment, then
requests /api/ and unauthenticated /api/auth/me without credentials. It reports HTML,
unreachable services, older backend contracts and the limits of Python-side diagnostics
(CORS/browser/phone accessibility still need actual testing). It never edits .env,
prints secrets/response bodies, or guesses a replacement URL. Account contract v2 is
advertised by /api/; frontend AND the actual configured backend must be updated/restarted.

Validation: nine isolated frontend suites, 65 TS/TSX syntax parses and 52 Python tests.
New suites: `node tests/api-responses.cjs`, `node tests/account-journey.cjs`,
`python -m unittest discover -s tests -p 'test_account_flows.py'`, and
`python -m unittest discover -s tests -p 'test_api_diagnostic.py'`.
Route-function tests mock DB/mail/password hashing; EmailStr is substituted with str in
isolated AST model tests (production retains real EmailStr). No full Expo semantic
check/build, real-device visual test, SMTP delivery, Mongo unique-index integration or
production login test was performed here. User-specific HTML routing failure is not
certified fixed until the actual deployment is diagnosed.
