# Liquid density calculator

A single-page calculator for the density of 345 inorganic and organic liquids at a given temperature, using constants from Perry's Chemical Engineers' Handbook.

## Use it

Open `index.html` in a browser. There is nothing to install or build.

1. Search for a substance by name, formula or CAS number.
2. Enter a temperature in °C, K or °F.
3. Read the density in kg/m³, g/cm³, mol/dm³ and lb/ft³, with the worked calculation.

You can also enter your own constants.

## Equation

ρ = C1 / C2^[1 + (1 − T/C3)^C4], with T in K and ρ in mol/dm³

Water uses a separate equation, with τ = 1 − T/647.096:

ρ = C1 + C2·τ^0.35 + C3·τ^(2/3) + C4·τ + C5·τ^(4/3)

Results are for the saturated liquid and are multiplied by molecular weight to give kg/m³.

## Data

- The constants follow the 8th edition (Table 2-32), taken from the open-source [chemicals](https://github.com/CalebBell/chemicals) library, version 1.5.2 (see `THIRD_PARTY_LICENSES.txt`). Other editions may differ slightly.
- The water equation was entered separately and has not yet been checked against the book. It came within about 0.4% of reference densities from 0 to 350 °C.
- 169 substances were compared with a separate published dataset (VDI) at one temperature each, and agreed within 3%. The others had only basic checks.

Check the constants against your copy of the handbook before using a result for design.
