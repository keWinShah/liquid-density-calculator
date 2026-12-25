# Liquid property calculators

One lookup page that covers everything, and twelve single-property calculators.

**All properties:** `component-properties/` gives the details of 9,929 components (molecular weight, CAS number, structure) and their phase, density, viscosity, heat capacity, thermal conductivity, vapor pressure and more at any temperature and pressure. Enter a mass flow to get molar and volume flow. Every output has its own unit menu.

**Single-property calculators:** twelve pages for inorganic and organic substances, as liquids and vapors. Eleven use constants from Perry's Chemical Engineers' Handbook. Surface tension uses the VDI Heat Atlas instead, because no Perry's table for it was available.

- `index.html`: density of 345 liquids in kg/m³, g/cm³, mol/dm³ and lb/ft³, with a volume and weight converter and a float test
- `vapor-pressure.html`: vapor pressure of 340 liquids in kPa, bar, atm, mmHg and psi, with the boiling point at any pressure the constants cover
- `heat-capacity.html`: liquid heat capacity of 343 liquids in kJ/(kg·K), J/(mol·K), kcal/(kg·°C) and Btu/(lb·°F), with the energy needed to heat or cool a chosen amount
- `vapor-heat-capacity.html`: ideal gas heat capacity of 345 vapors and gases in kJ/(kg·K), J/(mol·K), kcal/(kg·°C), cal/(mol·°C) and Btu/(lb·°F), with Cv and the Cp/Cv ratio, compared with air and the liquid, and the heat needed to warm a gas under a free or locked piston
- `heat-of-vaporization.html`: heat of vaporization of 344 liquids in kJ/kg, kJ/mol, kcal/kg and Btu/lb, with the energy and time needed to evaporate a chosen amount
- `heat-of-formation.html`: heat of formation of 344 substances as ideal gases at 298.15 K in kJ/mol, kJ/kg, kcal/mol, Btu/lbmol and Btu/lb, with Gibbs energy of formation, entropy and net heat of combustion, and a reaction calculator that balances the equation and gives the heat of reaction and equilibrium constant at a chosen temperature
- `viscosity.html`: viscosity of 337 liquids in mPa·s, Pa·s, mm²/s, cP, cSt and lb/(ft·s), with the Reynolds number and pressure loss in a pipe
- `vapor-viscosity.html`: viscosity of 345 vapors and gases in µPa·s, Pa·s, cP, µP and lb/(ft·s), with kinematic viscosity, compared with air and the liquid, and a dust-fall test
- `thermal-conductivity.html`: thermal conductivity of 340 liquids in W/(m·K), Btu/(h·ft·°F) and kcal/(h·m·°C), with the Prandtl number, thermal diffusivity and heat flow through a still layer
- `vapor-thermal-conductivity.html`: thermal conductivity of 345 vapors and gases in W/(m·K), mW/(m·K), Btu/(h·ft·°F) and kcal/(h·m·°C), compared with air and the liquid, with the heat that crosses a window gap filled with each gas
- `surface-tension.html`: surface tension of 171 liquids in mN/m, N/m, dyn/cm and lbf/ft, with the height each one climbs in a thin tube (VDI Heat Atlas data, not Perry's)
- `critical-properties.html`: critical temperature, pressure, volume and density, compressibility factor and acentric factor of 345 substances, with a map of liquid, gas and supercritical regions

SI units come first on these twelve pages, and temperatures start in kelvin. Other units are listed separately, and you can switch to them for input.

## Use them

Open any of the twelve calculators in a browser. There is nothing to install or build, and the pages link to each other. The all-properties page loads its data files as you search, so it needs to run from a website or a local server (such as `python3 -m http.server`), not from a double-clicked file.

1. Search for a substance by name, formula or CAS number.
2. Enter a temperature in K, °C or °F. (Heat of formation and critical properties need none.)
3. Read the result, with the worked calculation below it.

You can also enter your own constants.

## Equations

These are for the twelve single-property calculators. The all-properties page explains its own methods at the bottom of the page.

**Density:** ρ = C1 / C2^[1 + (1 − T/C3)^C4], with T in K and ρ in mol/dm³

Water uses a separate density equation, with τ = 1 − T/647.096:

ρ = C1 + C2·τ^0.35 + C3·τ^(2/3) + C4·τ + C5·τ^(4/3)

Densities are for the saturated liquid and are multiplied by molecular weight to give kg/m³.

**Vapor pressure:** ln P = C1 + C2/T + C3·ln T + C4·T^C5, with T in K and P in Pa

**Liquid heat capacity:** Cp = C1 + C2·T + C3·T² + C4·T³ + C5·T⁴, with T in K and Cp in J/(kmol·K)

Eleven substances (such as ammonia, methane and propane) use a second equation, with t = 1 − T/Tc:

Cp = C1²/t + C2 − 2·C1·C3·t − C1·C4·t² − C3²·t³/3 − C3·C4·t⁴/2 − C4²·t⁵/5

The heat needed is Cp added up over the temperature change, for the liquid only. It leaves out the energy for melting and boiling.

**Vapor heat capacity** uses two equations, both with T in K and Cp in J/(kmol·K). Table 2-156 is used wherever it applies:

Cp = C1 + C2·[(C3/T)/sinh(C3/T)]² + C4·[(C5/T)/cosh(C5/T)]²

Table 2-155 covers lower temperatures for some substances, and the whole range for argon, helium-4, neon and nitric oxide:

Cp = C1 + C2·T + C3·T² + C4·T³ + C5·T⁴

Cv is Cp − R. The heat for a temperature change is the integral of Cp for a free piston, or of Cv for a locked one.

**Heat of vaporization:** ΔHv = C1 × 10⁷ × (1 − Tr)^(C2 + C3·Tr + C4·Tr²), with Tr = T/Tc, T in K and ΔHv in J/kmol

**Heat of formation** is read straight from the table, for the ideal gas at 298.15 K. For most substances that burn, the page also gives the heat of formation as a liquid or solid: the heats of formation of the combustion products minus the net heat of combustion.

Reactions are for ideal gases, with ν the amounts in the balanced equation:

- ΔH = Σν·ΔHf of the products − Σν·ΔHf of the reactants. ΔG at 298.15 K is the same sum with Gibbs energies.
- At other temperatures, the integral of Cp from 298.15 K is added to each ΔHf, and the integral of Cp/T to the entropy, using the vapor heat capacity equations. Then ΔG = ΔH − T·ΔS.
- ln K = −ΔG/(R·T), for a standard pressure of 1 bar

**Liquid viscosity:** ln μ = C1 + C2/T + C3·ln T + C4·T^C5, with T in K and μ in Pa·s

The pipe section uses Re = density × speed × diameter / μ. Flow is treated as laminar below 2,100 and turbulent above 4,000. Pressure loss uses f = 64/Re for laminar flow and the Haaland equation for a smooth pipe in turbulent flow. Density comes from the density table.

**Vapor viscosity:** μ = C1·T^C2 / (1 + C3/T + C4/T²), with T in K and μ in Pa·s, for gas at low pressure

Kinematic viscosity is μ ÷ density. Density is pM/(RT) at 101.325 kPa, or at the vapor pressure where that is lower. The dust-fall test finds the steady speed of one round grain from Stokes' law, with the Cunningham correction for very small grains and the Schiller-Naumann correction for faster ones. It gives no result when the gas is too thin, or when the grain would land before reaching a steady speed.

**Liquid thermal conductivity:** k = C1 + C2·T + C3·T² + C4·T³ + C5·T⁴, with T in K and k in W/(m·K)

The Prandtl number is Cp·μ/k and thermal diffusivity is k/(density × Cp), using the other tables. Heat flow through a layer is area ÷ thickness × k added up over the temperature difference, for conduction only. The settling time is 0.5 × thickness² ÷ diffusivity, when the layer is within about 1% of steady flow.

**Vapor thermal conductivity:** k = C1·T^C2 / (1 + C3/T + C4/T²), with T in K and k in W/(m·K), for gas at low pressure

Heat across the window gap is area ÷ gap × k added up over the temperature difference. It leaves out radiation and circulating gas. The mean molecular speed is √(8RT/(πM)). When you choose a substance whose range doesn't cover the temperature, the page moves to the nearest end of the range and says so.

**Surface tension:** σ = A × (1 − Tr)^(B + C·Tr + D·Tr² + E·Tr³), with Tr = T/Tc, T in K and σ in N/m

The height in a tube is 4·σ·cos θ / (density × g × inside diameter), where θ is the contact angle and density comes from Perry's density table. It ignores the weight of the vapor, so it reads low near the critical point.

**Critical properties**, worked out from Perry's density and vapor pressure constants:

- Tc is the end point of both equations, and the two tables agree for every substance in both.
- Critical density is C1/C2 of the density equation (C1 for water), and Vc = 1/critical density.
- Pc is the vapor pressure equation at Tc.
- Zc = Pc·Vc/(R·Tc)
- ω = −1 − log₁₀(P at 0.7·Tc / Pc)

With your own constants, the map estimates the boiling line as log₁₀(P/Pc) = 7/3·(1 + ω)·(1 − Tc/T), and the sealed cell uses the Rackett equation for density.

## Data

**All properties**

- 132 common fluids use reference equations of state (from CoolProp). The rest use fitted data where it exists and estimates where it does not. Estimates are marked ≈, and each row names its source.
- It covers pure components only, apart from air and four refrigerant blends. About 2,300 liquids have no viscosity on record.
- Its results can differ slightly from the single-property calculators, because the sources differ.
- CAS numbers and some densities come from CAS Common Chemistry under CC BY-NC 4.0, which does not allow commercial use. See `component-properties/THIRD_PARTY_LICENSES.txt`.

**Single-property calculators**

Except for surface tension, the constants follow the 8th edition (Table 2-32 for density, Table 2-8 for vapor pressure, Table 2-153 for liquid heat capacity, Tables 2-155 and 2-156 for vapor heat capacity, Table 2-150 for heat of vaporization, Table 2-179 for heat of formation, Table 2-313 for liquid viscosity, Table 2-312 for vapor viscosity, Table 2-315 for liquid thermal conductivity, Table 2-314 for vapor thermal conductivity). They were taken from the open-source [chemicals](https://github.com/CalebBell/chemicals) library, version 1.5.2, except the vapor heat capacity constants and the heat of formation table, which it does not include. Those come from [ThermodynamicsTable.jl](https://github.com/JuliaPackageMirrors/ThermodynamicsTable.jl). Both licenses are in `THIRD_PARTY_LICENSES.txt`. Other editions may differ slightly. The surface tension constants come from the VDI Heat Atlas, 2nd edition, through the same library.

**Density checks**

- 169 substances were compared with a separate published dataset (VDI) at one temperature each, and agreed within 3%. The others had only basic checks.
- The water equation was entered separately and has not yet been checked against the book. It came within about 0.4% of reference densities from 0 to 350 °C.

**Vapor pressure checks**

- 336 substances were checked at separately published normal boiling points. 317 gave 1 atm within 5%. The page shows a warning for the other 19.
- 174 substances were compared with VDI at one temperature each, and 171 agreed within 5%. The exceptions are acetaldehyde (−7%), propadiene (+8%) and pentanoic acid (−27%).
- 2-Butanol, 2-pentanol, 2-hexanol, 2-octanol and 2-nonanol are missing because the library does not include them.

**Liquid heat capacity checks**

- 196 substances were compared with separately published data (CRC and Zábranský) at one temperature each, and 183 agreed within 5%. The page shows a warning for the other 13. The remaining 147 had only basic checks.
- Tc for the second equation is taken from the density table.
- Terephthalic acid and deuterium are missing because the library does not include them.

**Vapor heat capacity checks**

- The tables print the heat capacity at both ends of each range. The constants of all 345 substances reproduce those printed values within 0.5%. For hydrogen and nitric oxide, the powers of ten in the source file were wrong and were corrected with the printed values.
- The constants of Table 2-156 were also compared with a second, separate transcription and were identical.
- 255 substances were compared with separately published data (TRC, or Poling for three of them) at up to three temperatures: 247 agree within 5%. The page shows a warning on the other 8. The remaining 90 had no second source.
- Where the page changes from one equation to the other, the two agree within 1%.

**Heat of vaporization checks**

- 257 substances were compared with separately published data (CRC and VDI) at one to three temperatures each, and 247 agreed within 5%. The page shows a warning for the other 10. The remaining 87 had only basic checks.
- Boiling points come from the vapor pressure constants. Nine substances have none, so the page uses the chosen temperature for them.
- Terephthalic acid is missing because the library does not include it.

**Heat of formation checks**

- The table's own columns are tied together, so they can check each other. Gibbs energy worked out from the heat of formation and entropy agrees with the printed value within 1 kJ/mol for 337 of 340 substances. The other three (3-methyl-1-butanol, malonic acid and pentanal) are off by 1 to 5 kJ/mol.
- The heat of combustion was compared with the heat of formation for 330 substances. The page shows a warning on 8 where the two don't fit together.
- 303 substances were compared with separately published data (Active Thermochemical Tables, CRC, NIST, JANAF and API), and 289 agree with at least one of them within 5 kJ/mol. Another 30 could only be compared with Yaws, which may share its sources with Perry's. The page shows a warning on 18 that differ by more than 5 kJ/mol from every source used. The largest are the two trinitro compounds, ethyl benzoate, and acids such as acetic and formic acid.
- The source says that some of its tables were corrected or updated, so a few values may differ from the printed book.
- Dibromomethane has no heat of formation in this copy of the table.

**Liquid viscosity checks**

- 213 substances were compared with up to three separately published datasets (VDI, Viswanath and Natarajan, Dutt and Prasad). The page shows a warning for 21 that differ by more than 10%, where no other source near that temperature supports the value. The remaining 124 had only basic checks.
- Where the datasets disagree with each other, a warning is left out if one of them is within 10% of Perry's value. Hydrogen's comparison value was ignored because it is in the wrong units.
- Missing because the library does not include them: terephthalic acid, oxalic acid, methyl isocyanate, methylsilane, dimethylsilane, deuterium, nitrogen trifluoride and silicon tetrafluoride. Glycerol is also not in the table.

**Vapor viscosity checks**

- All 345 substances give positive values that rise with temperature across their whole range.
- 173 substances have a second source, the VDI Heat Atlas. They were compared at up to three temperatures: 171 agree within 5%. The other 172 had no second source.
- The page shows a warning on the two that don't: difluoromethane (10% below) and 1-octene (6% above at 600 K).

**Vapor thermal conductivity checks**

- All 345 substances give positive values across their whole range. Some constants look strange (very large or negative), but they cancel out in the equation.
- 174 substances have a second source, the VDI Heat Atlas. They were compared at up to three temperatures: 161 agree within 5% and 170 within 10%. The other 171 had no second source.
- The page shows a warning on the 13 that differ by more than 5%. The largest differences are chloroform (67% above at 600 K), propionic acid (39% below at 414 K), butyric acid (38% above at 436 K) and carbon tetrachloride (30% above at 600 K).

**Liquid thermal conductivity checks**

- 170 substances were compared with VDI at one or two temperatures each, and 164 agreed within 5%. The page shows a warning for the other 6. The remaining 170 had only basic checks.
- Missing because the library does not include them: terephthalic acid, deuterium, nitrogen trifluoride, silicon tetrafluoride and nitrous oxide.

**Surface tension checks**

- 147 substances were compared with one or more other published datasets (Jasper, Mulero and Somayajulu), and 134 agreed within 5% with at least one of them. The page shows a warning for the other 13. The remaining 24 had only basic checks.
- Water reads about 1% high: 72.8 mN/m at 298.15 K (25 °C), against the standard 72.0.
- Only substances that are also in the density list are included.

**Critical properties checks**

- These values are worked out, not copied from the critical constants table that Perry's prints, so the last digit may differ from it.
- They were compared with other published data (IUPAC, CRC, Mathews, NIST, PSRK, Passut and Danner). At least one source agreed within 1% on Tc for 283 of 301 substances, within 5% on Pc for 270 of 290, within 10% on Vc for 282 of 295, and within 0.03 on the acentric factor for 236 of 285. The page shows a warning on the 75 substances that differ on something. 43 substances had no second source.
- 2-butanol, 2-pentanol, 2-hexanol, 2-octanol and 2-nonanol have no Pc, Zc or acentric factor, because the library's copy of the vapor pressure table doesn't include them.

**Other values**

- The float test uses typical densities in kg/m³: cork 240, oak 700, ice 917, aluminum 2700 and steel 7850.
- The boiling point presets use typical absolute pressures in kPa: vacuum pump 5, Mount Everest summit 33.7, Denver 83.4, sea level 101.325 and pressure cooker 200.
- The pipe presets are typical values: drinking straw 5 mm at 0.3 m/s, garden hose 16 mm at 1 m/s, water main 300 mm at 1.5 m/s and oil pipeline 1000 mm at 2 m/s.

Check the constants against your own copy of the source before using a result for design.
