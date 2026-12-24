# Liquid density and vapor pressure calculators

Two calculators for inorganic and organic liquids, using constants from Perry's Chemical Engineers' Handbook.

- `index.html`: density of 345 liquids in kg/m³, g/cm³, mol/dm³ and lb/ft³
- `vapor-pressure.html`: vapor pressure of 340 liquids in kPa, bar, atm, mmHg and psi, with the normal boiling point

## Use them

Open either file in a browser. There is nothing to install or build, and each page links to the other.

1. Search for a substance by name, formula or CAS number.
2. Enter a temperature in °C, K or °F.
3. Read the result, with the worked calculation below it.

You can also enter your own constants.

## Equations

**Density:** ρ = C1 / C2^[1 + (1 − T/C3)^C4], with T in K and ρ in mol/dm³

Water uses a separate density equation, with τ = 1 − T/647.096:

ρ = C1 + C2·τ^0.35 + C3·τ^(2/3) + C4·τ + C5·τ^(4/3)

Densities are for the saturated liquid and are multiplied by molecular weight to give kg/m³.

**Vapor pressure:** ln P = C1 + C2/T + C3·ln T + C4·T^C5, with T in K and P in Pa

## Data

The constants follow the 8th edition (Table 2-32 for density, Table 2-8 for vapor pressure), taken from the open-source [chemicals](https://github.com/CalebBell/chemicals) library, version 1.5.2 (see `THIRD_PARTY_LICENSES.txt`). Other editions may differ slightly.

**Density checks**

- 169 substances were compared with a separate published dataset (VDI) at one temperature each, and agreed within 3%. The others had only basic checks.
- The water equation was entered separately and has not yet been checked against the book. It came within about 0.4% of reference densities from 0 to 350 °C.

**Vapor pressure checks**

- 336 substances were checked at separately published normal boiling points. 317 gave 1 atm within 5%. The page shows a warning for the other 19.
- 174 substances were compared with VDI at one temperature each, and 171 agreed within 5%. The exceptions are acetaldehyde (−7%), propadiene (+8%) and pentanoic acid (−27%).
- 2-Butanol, 2-pentanol, 2-hexanol, 2-octanol and 2-nonanol are missing because the library does not include them.

Check the constants against your copy of the handbook before using a result for design.
