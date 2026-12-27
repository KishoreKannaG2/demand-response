#!/usr/bin/env python3
"""
Generate derived CSV datasets from Ember India yearly/monthly data for GridFlex dashboard.
Creates 10+ real data sets in data/ directory.
"""

import pandas as pd
import json
import os

DATA_DIR = os.path.dirname(__file__)

# Load raw data
yearly = pd.read_csv(os.path.join(DATA_DIR, 'ember_india_yearly.csv'))
monthly = pd.read_csv(os.path.join(DATA_DIR, 'ember_india_monthly.csv'))

print(f"Loaded yearly: {yearly.shape}, monthly: {monthly.shape}")

# ============================================
# 1. India Total Capacity by Fuel (Yearly) - MW
# ============================================
cap_fuel = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Capacity') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == 'MW')
].pivot_table(index='Year', columns='Variable', values='Value', aggfunc='first')

cap_fuel = cap_fuel[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
cap_fuel.to_csv(os.path.join(DATA_DIR, 'india_capacity_by_fuel_yearly.csv'))
print(f"1. india_capacity_by_fuel_yearly.csv: {cap_fuel.shape}")

# ============================================
# 2. India Total Generation by Fuel (Yearly) - GWh
# ============================================
gen_fuel = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == 'GWh')
].pivot_table(index='Year', columns='Variable', values='Value', aggfunc='first')

gen_fuel = gen_fuel[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
gen_fuel.to_csv(os.path.join(DATA_DIR, 'india_generation_by_fuel_yearly.csv'))
print(f"2. india_generation_by_fuel_yearly.csv: {gen_fuel.shape}")

# ============================================
# 3. India Total Generation Share by Fuel (Yearly) - %
# ============================================
gen_share = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == '%')
].pivot_table(index='Year', columns='Variable', values='Value', aggfunc='first')

gen_share = gen_share[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
gen_share.to_csv(os.path.join(DATA_DIR, 'india_generation_share_by_fuel_yearly.csv'))
print(f"3. india_generation_share_by_fuel_yearly.csv: {gen_share.shape}")

# ============================================
# 4. India Total Emissions by Fuel (Yearly) - ktCO2
# ============================================
em_fuel = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Power sector emissions') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == 'ktCO2')
].pivot_table(index='Year', columns='Variable', values='Value', aggfunc='first')

em_fuel = em_fuel[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
em_fuel.to_csv(os.path.join(DATA_DIR, 'india_emissions_by_fuel_yearly.csv'))
print(f"4. india_emissions_by_fuel_yearly.csv: {em_fuel.shape}")

# ============================================
# 5. India Total CO2 Intensity (Yearly) - gCO2/kWh
# ============================================
intensity = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Power sector emissions') &
    (yearly['Subcategory'] == 'CO2 intensity') &
    (yearly['Unit'] == 'gCO2/kWh')
][['Year', 'Value']].rename(columns={'Value': 'CO2_intensity_gCO2_per_kWh'})
intensity.to_csv(os.path.join(DATA_DIR, 'india_co2_intensity_yearly.csv'), index=False)
print(f"5. india_co2_intensity_yearly.csv: {intensity.shape}")

# ============================================
# 6. State-level Capacity by Fuel (2024) - MW
# ============================================
state_cap_2024 = yearly[
    (yearly['Year'] == 2024) &
    (yearly['Category'] == 'Capacity') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == 'MW') &
    (yearly['State'] != 'India Total') &
    (yearly['State'] != 'Others')
].pivot_table(index=['State', 'State code'], columns='Variable', values='Value', aggfunc='first')

# Ensure all expected columns exist
fuel_cols = ['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']
for col in fuel_cols:
    if col not in state_cap_2024.columns:
        state_cap_2024[col] = 0.0
state_cap_2024 = state_cap_2024[fuel_cols]
state_cap_2024 = state_cap_2024.reset_index()
state_cap_2024.to_csv(os.path.join(DATA_DIR, 'state_capacity_by_fuel_2024.csv'), index=False)
print(f"6. state_capacity_by_fuel_2024.csv: {state_cap_2024.shape}")

# ============================================
# 7. State-level Generation by Fuel (2024) - GWh
# ============================================
state_gen_2024 = yearly[
    (yearly['Year'] == 2024) &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == 'GWh') &
    (yearly['State'] != 'India Total') &
    (yearly['State'] != 'Others')
].pivot_table(index=['State', 'State code'], columns='Variable', values='Value', aggfunc='first')

for col in fuel_cols:
    if col not in state_gen_2024.columns:
        state_gen_2024[col] = 0.0
state_gen_2024 = state_gen_2024[fuel_cols]
state_gen_2024 = state_gen_2024.reset_index()
state_gen_2024.to_csv(os.path.join(DATA_DIR, 'state_generation_by_fuel_2024.csv'), index=False)
print(f"7. state_generation_by_fuel_2024.csv: {state_gen_2024.shape}")

# ============================================
# 8. State-level Generation Share by Fuel (2024) - %
# ============================================
state_gen_share_2024 = yearly[
    (yearly['Year'] == 2024) &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Fuel') &
    (yearly['Unit'] == '%') &
    (yearly['State'] != 'India Total') &
    (yearly['State'] != 'Others')
].pivot_table(index=['State', 'State code'], columns='Variable', values='Value', aggfunc='first')

for col in fuel_cols:
    if col not in state_gen_share_2024.columns:
        state_gen_share_2024[col] = 0.0
state_gen_share_2024 = state_gen_share_2024[fuel_cols]
state_gen_share_2024 = state_gen_share_2024.reset_index()
state_gen_share_2024.to_csv(os.path.join(DATA_DIR, 'state_generation_share_by_fuel_2024.csv'), index=False)
print(f"8. state_generation_share_by_fuel_2024.csv: {state_gen_share_2024.shape}")

# ============================================
# 9. India Monthly Generation by Fuel (2024) - GWh
# ============================================
monthly_2024 = monthly[
    (monthly['State'] == 'India Total') &
    (monthly['Category'] == 'Electricity generation') &
    (monthly['Subcategory'] == 'Fuel') &
    (monthly['Unit'] == 'GWh')
].copy()

monthly_2024['Month'] = pd.to_datetime(monthly_2024['Date']).dt.month
monthly_pivot = monthly_2024.pivot_table(index='Month', columns='Variable', values='Value', aggfunc='first')
monthly_pivot = monthly_pivot[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
monthly_pivot = monthly_pivot.reset_index()
monthly_pivot['MonthName'] = monthly_pivot['Month'].map({1:'Jan',2:'Feb',3:'Mar',4:'Apr',5:'May',6:'Jun',7:'Jul',8:'Aug',9:'Sep',10:'Oct',11:'Nov',12:'Dec'})
monthly_pivot.to_csv(os.path.join(DATA_DIR, 'india_monthly_generation_by_fuel_2024.csv'), index=False)
print(f"9. india_monthly_generation_by_fuel_2024.csv: {monthly_pivot.shape}")

# ============================================
# 10. India Monthly Generation Share by Fuel (2024) - %
# ============================================
monthly_share = monthly[
    (monthly['State'] == 'India Total') &
    (monthly['Category'] == 'Electricity generation') &
    (monthly['Subcategory'] == 'Fuel') &
    (monthly['Unit'] == '%')
].copy()

monthly_share['Month'] = pd.to_datetime(monthly_share['Date']).dt.month
monthly_share_pivot = monthly_share.pivot_table(index='Month', columns='Variable', values='Value', aggfunc='first')
monthly_share_pivot = monthly_share_pivot[['Solar', 'Wind', 'Hydro', 'Nuclear', 'Coal', 'Gas', 'Bioenergy', 'Other Fossil', 'Other Renewables']]
monthly_share_pivot = monthly_share_pivot.reset_index()
monthly_share_pivot['MonthName'] = monthly_share_pivot['Month'].map({1:'Jan',2:'Feb',3:'Mar',4:'Apr',5:'May',6:'Jun',7:'Jul',8:'Aug',9:'Sep',10:'Oct',11:'Nov',12:'Dec'})
monthly_share_pivot.to_csv(os.path.join(DATA_DIR, 'india_monthly_generation_share_by_fuel_2024.csv'), index=False)
print(f"10. india_monthly_generation_share_by_fuel_2024.csv: {monthly_share_pivot.shape}")

# ============================================
# 11. Capacity Additions Year-over-Year (India Total) - MW
# ============================================
cap_additions = cap_fuel.diff().iloc[1:]
cap_additions.to_csv(os.path.join(DATA_DIR, 'india_capacity_additions_yearly.csv'))
print(f"11. india_capacity_additions_yearly.csv: {cap_additions.shape}")

# ============================================
# 12. India Total Key Metrics Summary (Yearly)
# ============================================
key_metrics = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Total') &
    (yearly['Variable'] == 'Total Generation') &
    (yearly['Unit'] == 'GWh')
][['Year', 'Value']].rename(columns={'Value': 'Total_Generation_GWh'})

# Add capacity total
cap_total = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Capacity') &
    (yearly['Subcategory'] == 'Aggregate fuel') &
    (yearly['Variable'] == 'Fossil') &
    (yearly['Unit'] == 'MW')
][['Year', 'Value']].rename(columns={'Value': 'Fossil_Capacity_MW'})

cap_clean = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Capacity') &
    (yearly['Subcategory'] == 'Aggregate fuel') &
    (yearly['Variable'] == 'Clean') &
    (yearly['Unit'] == 'MW')
][['Year', 'Value']].rename(columns={'Value': 'Clean_Capacity_MW'})

# Merge
metrics = key_metrics.merge(cap_total, on='Year').merge(cap_clean, on='Year')
metrics['Total_Capacity_MW'] = metrics['Fossil_Capacity_MW'] + metrics['Clean_Capacity_MW']
metrics['Clean_Capacity_Share_Pct'] = (metrics['Clean_Capacity_MW'] / metrics['Total_Capacity_MW'] * 100).round(1)

# Add emissions
em_total = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Power sector emissions') &
    (yearly['Subcategory'] == 'Total') &
    (yearly['Variable'] == 'Total emissions') &
    (yearly['Unit'] == 'ktCO2')
][['Year', 'Value']].rename(columns={'Value': 'Total_Emissions_ktCO2'})
metrics = metrics.merge(em_total, on='Year')

# Add CO2 intensity
intensity_df = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Power sector emissions') &
    (yearly['Subcategory'] == 'CO2 intensity') &
    (yearly['Unit'] == 'gCO2/kWh')
][['Year', 'Value']].rename(columns={'Value': 'CO2_Intensity_gCO2_per_kWh'})
metrics = metrics.merge(intensity_df, on='Year')

metrics.to_csv(os.path.join(DATA_DIR, 'india_key_metrics_yearly.csv'), index=False)
print(f"12. india_key_metrics_yearly.csv: {metrics.shape}")

# ============================================
# 13. State-level Clean Energy Share & Rank (2024)
# ============================================
state_clean = yearly[
    (yearly['Year'] == 2024) &
    (yearly['Category'] == 'Electricity generation') &
    (yearly['Subcategory'] == 'Aggregate fuel') &
    (yearly['Variable'] == 'Renewables') &
    (yearly['Unit'] == '%') &
    (yearly['State'] != 'India Total') &
    (yearly['State'] != 'Others')
][['State', 'State code', 'Value']].rename(columns={'Value': 'Clean_Share_Pct'})

# Add capacity
state_cap_total = yearly[
    (yearly['Year'] == 2024) &
    (yearly['Category'] == 'Capacity') &
    (yearly['Subcategory'] == 'Aggregate fuel') &
    (yearly['Variable'] == 'Renewables') &
    (yearly['Unit'] == 'MW') &
    (yearly['State'] != 'India Total') &
    (yearly['State'] != 'Others')
][['State', 'Value']].rename(columns={'Value': 'Renewable_Capacity_MW'})

state_rank = state_clean.merge(state_cap_total, on='State')
state_rank = state_rank.sort_values('Renewable_Capacity_MW', ascending=False).reset_index(drop=True)
state_rank['Rank'] = range(1, len(state_rank) + 1)
state_rank.to_csv(os.path.join(DATA_DIR, 'state_clean_energy_ranking_2024.csv'), index=False)
print(f"13. state_clean_energy_ranking_2024.csv: {state_rank.shape}")

# ============================================
# 14. India Total Emissions by Aggregate Fuel (Yearly)
# ============================================
em_agg = yearly[
    (yearly['State'] == 'India Total') &
    (yearly['Category'] == 'Power sector emissions') &
    (yearly['Subcategory'] == 'Aggregate fuel') &
    (yearly['Unit'] == 'ktCO2')
].pivot_table(index='Year', columns='Variable', values='Value', aggfunc='first')

em_agg = em_agg[['Clean', 'Fossil', 'Gas and Other Fossil', 'Hydro, Bioenergy and Other Renewables', 'Renewables', 'Wind and Solar']]
em_agg.to_csv(os.path.join(DATA_DIR, 'india_emissions_by_aggregate_fuel_yearly.csv'))
print(f"14. india_emissions_by_aggregate_fuel_yearly.csv: {em_agg.shape}")

# ============================================
# 15. Monthly Peak Demand & Load Profile (Derived from generation)
# ============================================
# Approximate monthly peak demand from monthly generation (assuming capacity factor ~0.5 for coal, etc.)
monthly_load = monthly[
    (monthly['State'] == 'India Total') &
    (monthly['Category'] == 'Electricity generation') &
    (monthly['Subcategory'] == 'Fuel') &
    (monthly['Unit'] == 'GWh')
].copy()

monthly_load['Month'] = pd.to_datetime(monthly_load['Date']).dt.month
monthly_total = monthly_load.groupby('Month')['Value'].sum().reset_index()
monthly_total.columns = ['Month', 'Total_Generation_GWh']
monthly_total['Approx_Peak_Demand_GW'] = (monthly_total['Total_Generation_GWh'] / (30 * 24) * 1.5).round(1)  # rough estimate
monthly_total['MonthName'] = monthly_total['Month'].map({1:'Jan',2:'Feb',3:'Mar',4:'Apr',5:'May',6:'Jun',7:'Jul',8:'Aug',9:'Sep',10:'Oct',11:'Nov',12:'Dec'})
monthly_total.to_csv(os.path.join(DATA_DIR, 'india_monthly_load_estimate_2024.csv'), index=False)
print(f"15. india_monthly_load_estimate_2024.csv: {monthly_total.shape}")

print("\n✅ Generated 15 derived CSV datasets!")