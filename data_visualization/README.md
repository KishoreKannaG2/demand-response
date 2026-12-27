# GridFlex Demand Response — India Power Sector Data Visualization

## Overview
Interactive dashboard analyzing India's electricity sector (2019-2024) to validate and calibrate the GridFlex Demand Response Simulator parameters. **Fixed: Charts now render with explicit hex colors; IIT Bombay V2X research section added.**

## Files
- `index.html` — Main interactive dashboard (open in browser)
- `data/` — Raw CSV data files + calibration JSON + **15 derived datasets**
  - `ember_india_yearly.csv` — Ember yearly electricity data (2019-2024, 36 states/UTs)
  - `ember_india_monthly.csv` — Ember monthly electricity data (2019-2024)
  - `gridflex_calibration.json` — Simulator calibration parameters
  
  **Derived datasets (generated from Ember source):**
  - `india_capacity_by_fuel_yearly.csv` — India total capacity by fuel (2019-2024, MW)
  - `india_generation_by_fuel_yearly.csv` — India total generation by fuel (2019-2024, GWh)
  - `india_generation_share_by_fuel_yearly.csv` — India generation share by fuel (2019-2024, %)
  - `india_emissions_by_fuel_yearly.csv` — India emissions by fuel (2019-2024, ktCO₂)
  - `india_emissions_by_aggregate_fuel_yearly.csv` — India emissions by aggregate fuel (2019-2024, ktCO₂)
  - `india_co2_intensity_yearly.csv` — India CO₂ intensity (2019-2024, gCO₂/kWh)
  - `india_key_metrics_yearly.csv` — Key metrics summary (capacity, generation, emissions, intensity)
  - `india_capacity_additions_yearly.csv` — Year-over-year capacity additions by fuel (MW)
  - `india_monthly_generation_by_fuel_2024.csv` — Monthly generation by fuel (2024, GWh)
  - `india_monthly_generation_share_by_fuel_2024.csv` — Monthly generation share by fuel (2024, %)
  - `india_monthly_load_estimate_2024.csv` — Estimated monthly peak demand (2024, GW)
  - `state_capacity_by_fuel_2024.csv` — State-level capacity by fuel (2024, MW, 36 states/UTs)
  - `state_generation_by_fuel_2024.csv` — State-level generation by fuel (2024, GWh)
  - `state_generation_share_by_fuel_2024.csv` — State-level generation share by fuel (2024, %)
  - `state_clean_energy_ranking_2024.csv` — State clean energy ranking (capacity + share, 2024)

## Dashboard Sections

### 1. Key Metrics (KPIs)
2024 snapshot: 467 GW total capacity, 98 GW solar, 48 GW wind, 25.5% clean generation share, 621 gCO₂/kWh intensity, 1,121 MtCO₂ total emissions.

### 2. Capacity Evolution
- Stacked area: Capacity by fuel (MW) showing solar 3.9× growth
- Grouped bar: Annual capacity additions — renewables dominate new builds

### 3. Generation Mix
- 100% stacked bar: Generation share (%) — coal at 74%, solar+wind at 12%
- Line: Absolute generation (GWh) — solar 2.9×, wind 1.3×

### 4. Emissions & Carbon Intensity
- Total emissions: 31% increase despite renewable growth
- CO₂ intensity: Plateaued at 620 gCO₂/kWh
- Emissions by fuel: Coal = 97% of power sector emissions

### 5. Monthly Patterns (2024)
Seasonal complementarity: Solar peaks Mar-Jun, Hydro Jul-Sep, Wind Jun-Sep

### 6. State-Level Comparison
Top 10 states by renewable capacity (Rajasthan, Gujarat, Tamil Nadu, Karnataka lead)
Clean generation share by state (Himachal, Karnataka, Rajasthan, Gujarat, Tamil Nadu lead)

### 7. **IIT Bombay Grid Integration Lab — V2X Research (NEW)**
Real-world pilot data from IIT Bombay's V2G/V2H field trials:
- **Pilot 1 (Residential V2G+V2H):** 5 EVs, 10 kW PV, 7.4 kW bidirectional → 3.2 kW peak shaving, 42% PV self-consumption increase, 87% round-trip efficiency
- **Pilot 2 (Public Charging V2G):** 8 EV fleet, 50 kW solar, 25 kW DC bidirectional × 4 → 150 kWh/day V2G, ₹10/kWh ancillary revenue, 94% availability
- **Kerala SEB Utility V2G:** 10 EVs (e-buses + cars), frequency regulation → 500 kW regulation capacity, <2s response, ₹1.2-1.8L/EV/year
- **GIZ Techno-Economic Study:** 2030 V2G potential 50-100 GWh, LCOE ₹3.5-5.5/kWh, grid savings ₹15,000 Cr/yr

**Interactive chart:** Multi-metric bar chart comparing all pilots across peak shaving, PV self-consumption, efficiency, daily V2G energy, revenue, availability.

### 8. Demand Response Opportunity Analysis
- Peak demand growth vs DR potential (24-36 GW at 10-15% participation)
- Duck curve: 25 GW/hour evening ramp aligns with GridFlex 1-hour DR event
- V2G potential: 15 GWh practical by 2027 (IIT Bombay calibrated: 1M EVs × 50 kWh × 30% V2G-ready)

### 9. Conclusive Findings (Project Novelty)
9 data-driven insights validating GridFlex simulator design parameters.

## Data Sources
| Source | Data | Access |
|--------|------|--------|
| **Ember Climate** | Yearly/monthly generation, capacity, emissions (2019-2024) | [CSV Download](https://ember-energy.org/data/india-electricity-data/) |
| **CEA** | Daily RE generation, installed capacity, LGBR 2026-27 | [gen-re.cea.gov.in](https://gen-re.cea.gov.in/reports), [cea.nic.in](https://cea.nic.in) |
| **Grid-India (NLDC)** | Daily PSP reports — peak demand, shortage, generation by source | [grid-india.in](https://grid-india.in/en/reports/daily-psp-report) |
| **IIT Bombay GIL** | V2X field pilot data, techno-economic reports | [ese.iitb.ac.in/~gil/v2g-posts](https://www.ese.iitb.ac.in/~gil/v2g-posts) |
| **IEEE DataPort** | 15-min SCADA data (Grid-Sentinel), peak demand series | [ieee-dataport.org](https://ieee-dataport.org) |

## Usage
```bash
# Open dashboard in browser
open /Users/sunderganesan/Downloads/kk/demand_response/data_visualization/index.html
```

## Regenerating Derived Datasets
```bash
cd data
python3 generate_derived.py
```
This script reads the raw Ember CSV files and produces 15 analysis-ready derived datasets.

## GridFlex Simulator Calibration Points
| Parameter | Data-Derived Value | Source |
|-----------|-------------------|--------|
| `gridDemand` (peak) | 240 GW | Grid-India PSP / Ember |
| `solarGen` (midday) | 42 GW (seasonal) | Ember monthly 2024 |
| `targetReduction` | 30 GW (12.5%) | Peak demand × participation |
| `eventDuration` | 1 hour (17-20h) | Duck curve analysis |
| `rewardRate` | ₹5/kWh (base), ₹10/kWh (V2G ancillary) | IIT Bombay V2G economics |
| `batteryAvail` | 15 GWh (2027 practical) | IIT Bombay + GIZ study |
| `batteryEfficiency` | 85% round-trip | IIT Bombay pilot measured |

## Key Insight for GridFlex
**The evening ramp (17-20h) of ~25 GW/hour creates a physical need for flexible resources that aligns precisely with GridFlex's 1-hour DR event design.** Solar surplus at midday (up to 42 GW) creates curtailment risk — DR events can shift load to midday. V2G from India's growing EV fleet (target 1M by 2027, 30% V2G-ready) provides 15 GWh of distributed storage at 85% round-trip efficiency, directly mappable to GridFlex's `batteryAvail` and efficiency parameters.

**IIT Bombay V2X research provides the first Indian field-validated parameters for V2G integration in demand response simulators.**