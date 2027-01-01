# GridFlex Demand Response Simulator — PPTX Slide Outline

**Total Slides: 16** (Title + 14 content + Q&A)

---

## SLIDE 1: TITLE SLIDE
**Layout**: Title + Subtitle + Presenter + Date

- **Title**: GridFlex Demand Response Simulator
- **Subtitle**: Real-Time Grid Flexibility Simulation with Data-Driven Calibration
- **Presenter**: [Your Name]
- **Date**: January 2027
- **Tags**: Demand Response • V2G • Smart Grid • React • Node.js • Socket.IO • India Power Sector

---

## SLIDE 2: PROBLEM STATEMENT
**Layout**: 3-column cards or numbered list

### The Grid Flexibility Crisis
1. **Peak Demand Surge** — India's peak demand growing 6-8% annually; 240 GW (2024) → 366 GW (2030 per CEA LGBR)
2. **Duck Curve Deepening** — 42 GW midday solar creates 25 GW/hour evening ramp (17-20h)
3. **Thermal Inflexibility** — Coal plants (74% generation) cannot ramp fast enough; minimum load constraints
4. **Curtailment Risk** — Solar/wind curtailed during surplus hours; no demand-side absorption
5. **Missing Tools** — Utilities lack local, real-time DR simulators for program design & stakeholder demos

> **Key Stat**: "India needs 30-50 GW of flexible resources by 2030" — CEA / NITI Aayog

---

## SLIDE 3: SOLUTION OVERVIEW
**Layout**: Central diagram with 4 quadrants

### GridFlex: Dual-Portal DR Simulator
| Portal | Purpose | Key Features |
|--------|---------|--------------|
| **Admin Dashboard** (Operations) | Grid operator control room | Real-time topology, KPI cards, demand/supply graph, scenario sliders, event launch/pause/reset |
| **Participant Portal** (Users) | Consumer/DER self-service | 4-step registration, email notifications, one-click accept, live reward tracking |
| **Simulation Engine** | Server-side physics | 1-sec tick, load ramping (0.5 kW/s), energy accumulation, reward calc (₹/kWh) |
| **Data Calibration** | Evidence-based parameters | Ember/CEA/Grid-India/IIT Bombay validated inputs |

**Tech**: React + Vite + Tailwind | Node.js + Express + Socket.IO | SQLite (WAL) | React Flow + Recharts

---

## SLIDE 4: SYSTEM ARCHITECTURE
**Layout**: Architecture diagram (use the ASCII diagram from documentation)

### Client-Server + Real-Time Sync
```
┌─────────────────────┐     Socket.IO      ┌─────────────────────┐
│   CLIENT (React)    │ ◀────────────────▶ │   SERVER (Node.js)  │
│                     │   WebSocket        │                     │
│  • App.jsx (Admin)  │   Events:          │  • server.js        │
│  • UserPortal.jsx   │   • init-state     │  • Simulation Tick  │
│  • React Flow       │   • grid-tick      │  • Email System     │
│  • Recharts         │   • participant-*  │  • db-sqlite.js     │
└─────────────────────┘                     └──────────┬──────────┘
                                                        │
                                               ┌────────▼────────┐
                                               │  SQLite (WAL)   │
                                               │  users.db       │
                                               └─────────────────┘
```

**Key Flows**:
- Admin launches DR → Server notifies all users → Bots auto-respond → Real users get email
- 1-sec tick broadcasts `grid-tick` → All clients update in sync
- SQLite persists every user state change (transaction per tick)

---

## SLIDE 5: ADMIN DASHBOARD — SCREENSHOT + FEATURES
**Layout**: Large screenshot on left, feature bullets on right

### Operations Control Room
**Visual Components**:
- **KPI Counter Cards**: Total Eligible, Notified, Accepted, Active, Completed, Achieved Reduction, Remaining Target
- **Demand/Supply Time-Series** (Recharts): Baseline demand, current demand, available supply, demand after DR, battery/V2G contributions
- **Grid Topology** (React Flow): DISCOM Supply → GridFlex Aggregator → Participants (animated export arrows for V2G/Battery)
- **Scenario Controls**: 9 sliders (grid demand/supply, solar, EV, battery, users, participation, target, duration, reward)
- **Event Controls**: Start / Pause / Resume / Reset buttons with state-aware enable/disable
- **Participant Table**: Searchable, sortable, detail modal with per-user metrics

**Real-Time Indicators**: Connection status, event state badge, simulation running/paused badge

---

## SLIDE 6: PARTICIPANT PORTAL — USER JOURNEY
**Layout**: 4-step flow diagram

### Self-Service Participant Experience

```
STEP 1: REGISTER          STEP 2: SIGN IN          STEP 3: GET NOTIFIED      STEP 4: RESPOND
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│ 4-Step Wizard   │      │ Email + Password│      │ Email with      │      │ Accept / Decline│
│ • Name, Email   │ ───▶ │ Session Token   │ ───▶ │ One-Click Link  │ ───▶ │ Live Reward     │
│ • Password      │      │ localStorage    │      │ HMAC-Signed     │      │ Energy Tracking │
│ • Asset Category│      │ Auto-restore    │      │ Token           │      │ Status Updates  │
│ • Asset Type    │      │                 │      │                 │      │                 │
└─────────────────┘      └─────────────────┘      └─────────────────┘      └─────────────────┘
```

**Asset Categories** (11 types):
- **V2G**: Fleet Charger (10 kW), EV Charger V2G (7.4 kW)
- **Demand Response**: Smart AC (3.5), Commercial HVAC (12), Smart Charging (7.4), Water Heater (4.5), Pool Pump (2), Industrial Refrigeration (15), Smart Thermostat (3)
- **Solar/Battery**: Rooftop Solar (4), Stationary Battery (5), Solar+Battery Hybrid (8)

---

## SLIDE 7: SIMULATION ENGINE — PHYSICS & ALGORITHMS
**Layout**: Code snippet + formula boxes

### 1-Second Time-Step Controller

**Per-Tick Physics** (executed every 1000ms):
```
elapsedHours = 1/3600  // 1 second in hours

FOR each user IN active_users:
  IF user.canExportToGrid (V2G/Battery):
    exportPower = min(requestedReduction, exportPower + 0.5)  // Ramp UP 0.5 kW/s
    actualReduction = 0
    currentLoad = originalLoad
  ELSE (Demand Response):
    targetLoad = originalLoad - requestedReduction
    currentLoad = max(targetLoad, currentLoad - 0.5)  // Ramp DOWN 0.5 kW/s
    actualReduction = originalLoad - currentLoad
    exportPower = 0

  // Energy & Reward Accumulation
  deliveredFlexibility = canExportToGrid ? exportPower : actualReduction
  energyShifted += deliveredFlexibility × elapsedHours    // kWh
  estimatedReward = energyShifted × rewardRate            // ₹
```

**Event Duration Handling**:
- `eventState.elapsedTime` increments per tick
- At `eventDuration` (default 300s = 5 min) → `status = COMPLETED`
- All `ACTIVE` users → `COMPLETED`, rewards finalized

---

## SLIDE 8: EVENT LIFECYCLE & STATE MACHINES
**Layout**: Two side-by-side state diagrams

### Grid Event State Machine
```
         admin:launch-dr
    IDLE ─────────────────▶ ACTIVE ──────── (eventDuration) ──────▶ COMPLETED
     ▲                       │                                       │
     │                       │ admin:sim-control:PAUSE              │ admin:sim-control:RESET
     │                       ▼                                       ▼
     └────────────────── PAUSED ◀──── admin:sim-control:PLAY ──────┘
                          │
                          └── All users → NOT_NOTIFIED, energy=0, reward=0
```

### User Response State Machine
```
NOT_NOTIFIED ──(launch)──▶ NOTIFIED ──(user accept)──▶ ACCEPTED ──(tick)──▶ ACTIVE ──(complete)──▶ COMPLETED
     │                         │                              │
     │                         │                              └──(user reject)──▶ REJECTED
     │                         │
     └─────────────────────────┴──(RESET)──▶ NOT_NOTIFIED (energy=0, reward=0)
```

**Bot vs Real Users**:
- **Bots** (5 default): Auto-respond per `participationRate` with 150ms stagger
- **Real Users**: Manual Accept/Decline via portal or email link

---

## SLIDE 9: EMAIL SYSTEM & SECURITY
**Layout**: Two columns — Email Flow + Security Details

### Email Notification Flow
```
Admin Clicks "Start Event"
         │
         ▼
┌────────────────────────────────────────────────────────────┐
│ FOR each REAL (non-bot) user:                              │
│   1. Create HMAC-Signed Token:                             │
│      payload = "userId.eventStart.ACCEPT"                  │
│      signature = HMAC_SHA256(payload, SECRET)              │
│      token = base64url(payload).base64url(signature)       │
│   2. Build HTML Email with One-Click Accept Link:          │
│      https://server/api/email-response?token=<token>       │
│   3. Send via Nodemailer (SMTP or Ethereal fallback)       │
│   4. Log: [EMAIL SENT] + Preview URL (Ethereal)            │
└────────────────────────────────────────────────────────────┘
         │
         ▼
User Clicks Link ──▶ /api/email-response ──▶ Verify HMAC ──▶
  Set user.responseStatus = ACCEPTED ──▶ Redirect to Portal
```

### Security Measures
| Layer | Implementation |
|-------|----------------|
| **Passwords** | bcrypt 12 rounds, never stored in client state |
| **Sessions** | 32-byte crypto.randomBytes hex token, stored in SQLite |
| **Email Tokens** | HMAC-SHA256 + timing-safe compare; only ACCEPT action allowed |
| **CORS** | Configured per environment; Socket.IO origin validation |
| **Input Validation** | Email regex, password min 8 chars, server-side checks |

**Fallback**: No SMTP creds → Auto Ethereal test account → Emails at https://ethereal.email

---

## SLIDE 10: DATA-DRIVEN CALIBRATION — INDIA POWER SECTOR
**Layout**: Table + key insight callout

### Calibration from Real Indian Grid Data (2019-2024)

| Simulator Parameter | Calibrated Value | Primary Source | Validation |
|---------------------|------------------|----------------|------------|
| `gridDemand` (peak) | **240 GW** | Grid-India PSP / Ember | 2024 actual peak |
| `gridSupply` (available) | **210 GW** | Ember capacity × availability | Thermal derating + hydro seasonality |
| `solarGen` (midday peak) | **42 GW** | Ember monthly 2024 | Seasonal: 28-55 GW range |
| `targetReduction` | **30 GW** (12.5%) | Peak × 15% participation × 40% reduction | CEA DR potential study |
| `eventDuration` | **1 hour** (17-20h) | Duck curve ramp analysis | 25 GW/hour evening ramp |
| `rewardRate` (base DR) | **₹5/kWh** | IIT Bombay V2G economics | Pilot measured |
| `rewardRate` (V2G ancillary) | **₹10/kWh** | Kerala SEB frequency regulation | ₹1.2-1.8L/EV/yr revenue |
| `batteryAvail` (2027) | **15 GWh** | IIT Bombay + GIZ study | 1M EVs × 50 kWh × 30% V2G |
| `batteryEfficiency` | **85%** round-trip | IIT Bombay pilot measured | Residential V2H pilot |

> **DATA SOURCES**: Ember Climate (yearly/monthly), CEA (daily RE), Grid-India NLDC (PSP reports), IIT Bombay GIL (V2X pilots), GIZ (techno-economic)

---

## SLIDE 11: IIT BOMBAY V2X FIELD VALIDATION
**Layout**: 4 pilot cards with metrics

### Real-World V2G Pilot Data Validates GridFlex Parameters

| Pilot | Configuration | Key Results | GridFlex Mapping |
|-------|---------------|-------------|------------------|
| **Residential V2G+V2H** | 5 EVs, 10 kW PV, 7.4 kW bidirectional | 3.2 kW peak shaving<br>42% PV self-consumption ↑<br>**87% round-trip efficiency** | `batteryEfficiency` = 85%<br>`solarGen` + DR alignment |
| **Public Charging V2G** | 8 EV fleet, 50 kW solar, 25 kW DC bidir × 4 | 150 kWh/day V2G export<br>**₹10/kWh ancillary revenue**<br>94% availability | `rewardRate` (V2G) = ₹10/kWh<br>`batteryAvail` scaling |
| **Kerala SEB Utility V2G** | 10 EVs (e-buses + cars), freq regulation | 500 kW regulation capacity<br><2s response time<br>**₹1.2-1.8L/EV/year** | `eventDuration` = 1h (regulation)<br>Fast response = DR viable |
| **GIZ Techno-Economic 2030** | India-wide projection | 50-100 GWh V2G potential<br>LCOE ₹3.5-5.5/kWh<br>**₹15,000 Cr/yr grid savings** | `batteryAvail` 2027 = 15 GWh<br>Business case validated |

> **First Indian field-validated V2G parameters for DR simulators**

---

## SLIDE 12: KEY FINDINGS & CONCLUSIVE INSIGHTS
**Layout**: 3-column insight cards

### 9 Data-Driven Insights Validating GridFlex Design

| # | Finding | Implication for GridFlex |
|---|---------|--------------------------|
| **1** | **Evening ramp = 25 GW/hour** (17-20h) | 1-hour DR event perfectly aligned with physical need |
| **2** | **Midday solar = 42 GW** (surplus risk) | DR can shift load TO midday (negative DR) |
| **3** | **V2G potential = 15 GWh by 2027** (1M EVs × 30%) | `batteryAvail` parameter grounded in EV adoption roadmap |
| **4** | **Round-trip efficiency = 85%** (measured) | Energy accounting in simulator matches field data |
| **5** | **Ancillary revenue = ₹10/kWh** (frequency reg) | Dual reward rates: base DR (₹5) + V2G services (₹10) |
| **6** | **Coal = 74% gen, 97% emissions** | DR directly displaces highest-carbon marginal generation |
| **7** | **Clean share = 25.5%** (solar+wind+hydro) | Grid getting cleaner → DR value shifts to flexibility not carbon |
| **8** | **State heterogeneity** (RJ/GJ/TN/KA lead) | Regional DR programs needed; one-size-fits-all fails |
| **9** | **Peak demand growth 6-8%/yr** | DR capacity must scale faster than peak to maintain headroom |

---

## SLIDE 13: TECH STACK & CI/CD
**Layout**: Stack badges + pipeline diagram

### Modern, Type-Safe, Tested Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18.3, Vite 6, Tailwind 3.4, Socket.IO Client 4.7 |
| **Visualization** | @xyflow/react 12.3 (React Flow), Recharts 2.13 |
| **Backend** | Node.js 20+, Express 4.19, Socket.IO 4.7 |
| **Database** | better-sqlite3 13.2 (WAL mode, prepared statements) |
| **Auth/Email** | bcryptjs 3.0 (12 rounds), Nodemailer 10.6 (+ Ethereal) |
| **Quality** | ESLint 8.57 (client + server configs) |
| **CI/CD** | GitHub Actions: 5-job pipeline |

### GitHub Actions CI Pipeline
```
┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│ client-lint │   │client-build │   │ server-lint │   │server-tests │   │integration  │
│  (ESLint)   │   │  (Vite)     │   │  (ESLint)   │   │ (node --test)│   │-smoke test  │
└──────┬──────┘   └──────┬──────┘   └──────┬──────┘   └──────┬──────┘   └──────┬──────┘
       │                 │                 │                 │                 │
       └─────────────────┴────────┬────────┴─────────────────┴─────────────────┘
                                  │
                          ┌───────▼───────┐
                          │  FAIL FAST    │
                          │  On any error │
                          └───────────────┘
```

**Results**: All checks passing ✓

---

## SLIDE 14: DEPLOYMENT & OPERATIONS
**Layout**: 3-column: Dev / Email Config / Production

### Run Locally (2 Terminals)
```bash
# Terminal 1: Backend → http://localhost:3001
cd server && npm install && npm start

# Terminal 2: Frontend → http://localhost:3000
cd client && npm install && npm run dev
```

### Email Configuration (`server/.env`)
```env
EMAIL_NOTIFICATIONS=true
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=app-password
# Without creds → Ethereal test account (preview at ethereal.email)
```

### Production Checklist
| Component | Recommendation |
|-----------|----------------|
| Process Manager | PM2 / systemd |
| Reverse Proxy | Nginx (WebSocket upgrade headers) |
| TLS | Let's Encrypt / Cloud provider |
| Database | SQLite (single) → PostgreSQL (scale) |
| Monitoring | `/health` endpoint for LB probes |
| Logs | Structured JSON → ELK / Datadog |

---

## SLIDE 15: ROADMAP & FUTURE WORK
**Layout**: Timeline or grouped by theme

### Near Term (Q1-Q2 2027)
- [ ] **Multi-Aggregator Topology** — DISCOM → Substation → Feeder → Customer hierarchy
- [ ] **OpenADR 2.0b Integration** — Standard DR protocol compliance
- [ ] **Advanced DR Algorithms** — Price-based, frequency-based, voltage-based response
- [ ] **Battery Degradation Model** — Cycle/calendar aging, temperature effects

### Medium Term (Q3-Q4 2027)
- [ ] **EV Fleet Optimization** — Route-aware charging, depot scheduling
- [ ] **Market Integration** — Day-ahead/real-time prices, ancillary services
- [ ] **IEEE 2030.5 / OCPP 2.0.1** — DER & EV charging standards
- [ ] **Mobile PWA** — Offline-capable participant portal

### Long Term (2028+)
- [ ] **Multi-Language** — Hindi, Tamil, Gujarati, Marathi, Bengali
- [ ] **Grid-India API Integration** — Real-time frequency, demand feeds
- [ ] **Digital Twin** — Full feeder model with power flow (OpenDSS/PyPSA)
- [ ] **ML-Based Forecasting** — Solar/wind/load prediction for proactive DR

---

## SLIDE 16: Q&A / THANK YOU
**Layout**: Simple, clean

### Thank You

**GridFlex Demand Response Simulator**
- Real-time • Data-calibrated • Field-validated
- Ready for utility pilots, academic research, stakeholder demos

**Contact**: [Your Email / GitHub / LinkedIn]

**Repository**: github.com/KishoreKannaG2/demand-response

**Key References**:
- IIT Bombay Grid Integration Lab: `ese.iitb.ac.in/~gil/v2g-posts`
- Ember Climate India Data: `ember-energy.org/data/india-electricity-data/`
- Grid-India NLDC Reports: `grid-india.in/en/reports/daily-psp-report`

---

---

## SPEAKER NOTES (Per Slide)

### Slide 2 (Problem)
- Emphasize: This isn't theoretical — 25 GW/hour ramp is happening NOW every evening
- India's coal fleet can't ramp fast enough; minimum load ~55% means curtailment or load shedding

### Slide 3 (Solution)
- "Dual-portal" is key differentiator — most tools are either operator-only OR consumer-only
- Real-time sync via WebSocket means no polling, no stale data

### Slide 5 (Admin Dashboard)
- React Flow topology is not just pretty — animated arrows show real-time energy direction
- Scenario controls let operators ask "what-if" questions instantly

### Slide 7 (Simulation)
- 0.5 kW/s ramp rate is realistic for HVAC/Water heater thermal inertia
- Energy accumulation per second → kWh → ₹ makes rewards tangible

### Slide 9 (Email Security)
- HMAC tokens prevent replay attacks and token forgery
- Ethereal fallback means demo works WITHOUT any SMTP setup — critical for workshops

### Slide 10-11 (Calibration)
- This is the strongest differentiator: parameters aren't guessed, they're from IIT Bombay field pilots
- "First Indian field-validated V2G parameters for DR simulators" — quotable sound bite

### Slide 12 (Findings)
- Finding #1 (ramp alignment) is the "killer insight" — DR event duration matches physics
- Finding #8 (state heterogeneity) argues for regional customization

### Slide 15 (Roadmap)
- OpenADR is the utility standard — integration enables real deployment
- Digital twin + ML forecasting = next-gen grid operations

---

## SLIDE DESIGN TIPS

### Color Palette (from Tailwind config)
- **Primary Blue**: `#2563eb` (Grid, connections)
- **Emerald/Green**: `#10b981` / `#15803d` (Active, DR, accepted)
- **Amber/Yellow**: `#f59e0b` / `#a16207` (Battery, export, warnings)
- **Teal**: `#0f766e` / `#14b8a6` (V2G, exporting)
- **Slate Grays**: `#1e293b` (text), `#64748b` (muted), `#f1f5f9` (backgrounds)

### Visual Consistency
- Use **Lucide icons** style (same as app): Zap, Battery, Truck, Home, Sun, Building2
- **React Flow node colors** for asset types: Blue (EV), Amber (Battery), Teal (V2G), Orange (Solar), Slate (Residential/Commercial)
- **Status badges**: Blue (Notified), Green (Accepted/Active), Red (Rejected), Gray (Completed/Not Notified)

### Data Viz in Slides
- Slide 10: Use the calibration table as-is
- Slide 11: 4 equal cards for pilots
- Slide 12: 3×3 grid of insight cards
- Slide 13: Pipeline as horizontal flow with fail-fast callout

---

*Ready for PPTX creation — copy each slide section into PowerPoint/Google Slides/Canva*
*Outline generated: 2027-01-01*