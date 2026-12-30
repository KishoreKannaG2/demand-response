# GridFlex Demand Response Simulator — Change Log

## 2026-12-30 — User Portal Blank Page Fix

**Problem:** Clicking "User Dashboard" (2nd option) from EntryPoint showed a blank page.

**Root Causes:**
1. `SERVER_URL` was undefined in `client/src/UserPortal.jsx` (only defined in `App.jsx`), causing `ReferenceError` on socket connection.
2. Rules-of-hooks violation: a `useEffect` for URL auto-select was placed after conditional early returns (`if (loading) return`), so hook count changed when `loading` flipped.

**Fixes (`client/src/UserPortal.jsx`):**
- Added `const SERVER_URL = 'http://127.0.0.1:3001';` at module scope.
- Moved URL auto-select logic from `useEffect` into render-time `if` block so all hooks stay at top of component.

**Verification:** `npm run build` ✓ (no errors)

---

## 2026-12-30 — Demand Response Card Shows Only During Active Events

**Problem:** The "Demand response request" card (Accept/Decline) appeared persistently for users with stale `NOTIFIED` status, even when no event was running (eventState = IDLE). This happened because:
1. Server `loadUsers()` rehydrated persisted user statuses (e.g., `NOTIFIED`) on boot without resetting them when `eventState` is `IDLE`.
2. Client `canRespond` logic only checked `userDetails.responseStatus`, ignoring `eventState.status`.

**Fixes:**

**Server (`server/server.js`):**
- In `loadUsers()`, when `eventState.status === 'IDLE'`, reset all real (non-bot) users to `responseStatus = 'NOT_NOTIFIED'` and persist the correction via `updateUsers(users)`.

**Client (`client/src/UserPortal.jsx`):**
- Added `const isEventActive = eventStatus === 'ACTIVE' || eventStatus === 'PAUSED';`
- Changed `canRespond` to: `isEventActive && (userDetails.responseStatus === 'NOTIFIED' || userDetails.responseStatus === 'PENDING')`
- Updated status message for `NOTIFIED` to show "Awaiting the next demand response event" when `!isEventActive`.

**Verification:** `npm run build` ✓ (no errors)

---

## Files Modified
- `client/src/UserPortal.jsx` — 3 edits
- `server/server.js` — 1 edit

---

*This log tracks user-requested changes for future reference.*

---

## 2026-12-30 — Grid Supply Must Be Below Demand (Default Scenario Fix)

**Problem:** Default scenario had `gridSupply: 600 MW` > `gridDemand: 500 MW`, meaning excess supply. A demand response event only makes sense when demand exceeds supply (grid deficit).

**Fixes:**

**Server (`server/server.js`):**
- Changed default `gridDemand: 550 MW`, `gridSupply: 500 MW` (50 MW deficit)
- Added validation warning in `admin:update-scenario` handler when admin sets `gridSupply >= gridDemand`

**Client (`client/src/App.jsx`):**
- Updated `DEFAULT_SCENARIO` to match server: `gridDemand: 550`, `gridSupply: 500`

**Client (`client/src/components/ScenarioControls.jsx`):**
- Adjusted `gridSupply` slider range from `min: 550` → `min: 400` (same as demand) so admin can set supply below demand
- Added visual warning badge when `gridSupply >= gridDemand`: "⚠ Supply ≥ Demand — no deficit to mitigate"

**Verification:** `npm run build` ✓ (no errors)

---

## 2026-12-30 — CI Pipeline & Linting Setup

**Goal:** Add GitHub Actions CI pipeline to catch errors before they reach production, plus ESLint configs for both client and server.

**Changes:**

**Repository Root (`.github/workflows/ci.yml`):**
- Multi-job pipeline: client-lint → client-build, server-lint → server-tests, integration-smoke
- Runs on push/PR to main
- Node 20 with npm caching
- Fails fast on any check failure

**Client (`client/`):**
- Added ESLint 8 with React recommended config (`.eslintrc.cjs`)
- Added `lint` script: `eslint src`
- Fixed lint warnings: removed unused `Target` import, removed unused sort state variables
- Dev deps: `eslint`, `@eslint/js`, `eslint-plugin-react`, `eslint-plugin-react-refresh`, `globals`

**Server (`server/`):**
- Added ESLint 8 with Node/CommonJS config (`.eslintrc.cjs`)
- Added `lint` and `test` scripts
- Fixed unused `changes` variable
- Added `/health` endpoint for integration smoke test
- Added basic test file (`calculateSummary.test.js`) that validates syntax
- Dev deps: `eslint`, `@eslint/js`

**Verification:**
- `cd client && npm run lint` → ✓ (0 errors, 0 warnings)
- `cd client && npm run build` → ✓
- `cd server && npx eslint .` → ✓ (0 errors, 0 warnings)
- `cd server && node --check server.js` → Syntax OK
- `cd server && node --test` → ✓ 1 test passing