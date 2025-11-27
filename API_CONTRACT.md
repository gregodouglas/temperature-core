# Temperature Library API Contract (Draft)

## Scope
- Core units: celsius, fahrenheit, kelvin, rankine. Aliases allowed: `c`, `f`, `k`, `r`, plus symbol variants `°c`, `°f`, `°r`; mixed-case accepted and normalized.
- Extended historical scales (e.g., Réaumur, Delisle) deferred; may ship in a separate optional module later.
- Zero runtime dependencies; author in TypeScript (strict).

## Types
- `Unit` union: `'celsius' | 'fahrenheit' | 'kelvin' | 'rankine'`.
- `UnitAlias` includes shorthand/symbols; normalization returns `Unit | null`.
- `ErrorMode`: `'throw' | 'null' | 'coerce'` (coerce normalizes casing/aliases; still throws if unrecognized).
- `PrecisionOptions`: `{ decimals?: number; trailingZeros?: boolean }` (default decimals: 3; trailingZeros default: false).
 - Default error mode: `'throw'`.
 - Default tolerance for equality: `1e-9` (in target unit).

## Temperature Value Object (immutable)
- Factories: `fromCelsius(n)`, `fromFahrenheit(n)`, `fromKelvin(n)`, `fromRankine(n)`. Internally stores Kelvin with full precision to simplify absolute-zero validation and consistent math.
- Accessors:
  - `to(unit: Unit, opts?: { precision?: PrecisionOptions; onError?: ErrorMode }) => Temperature` (returns new Temperature in target unit).
  - `asNumber(unit: Unit, opts?: { precision?: PrecisionOptions; onError?: ErrorMode }) => number | null`.
  - `format(opts?: { unit?: Unit; decimals?: number; trailingZeros?: boolean; unitLabel?: 'symbol' | 'name' | 'none' }) => string`.
- Math/helpers:
  - `add(delta: number, unit?: Unit) => Temperature`
  - `subtract(delta: number, unit?: Unit) => Temperature`
  - `equals(other: Temperature | number, tolerance?: number, unit?: Unit) => boolean` (default tolerance small, e.g., 1e-9).
  - `clamp(min: Temperature | number, max: Temperature | number, unit?: Unit) => Temperature`
  - `inRange(min, max, unit?: Unit) => boolean`
- Parsing (static): `parse(input: string, opts?: { defaultUnit?: Unit; onError?: ErrorMode }) => Temperature | null`.

## Pure Utilities (tree-shakeable)
- `convert(value: number, from: Unit | UnitAlias, to: Unit, opts?: { precision?: PrecisionOptions; onError?: ErrorMode }) => number | null`.
- `normalizeUnit(input: string) => Unit | null`.
- `round(value: number, decimals?: number, trailingZeros?: boolean) => number | string` (string only if trailing zeros requested).
- `isValidUnit(input: string) => boolean`.

## Error Strategy
- Default: throw on invalid unit/input in class methods and utilities.
- Caller can override per call with `onError: 'null' | 'coerce'`.
- Coercion rules: trim, lowercase, accept symbols and single-letter aliases; still error if unknown.

## Precision Rules
- Internal storage keeps full precision (no rounding on mutation).
- Output rounding only in `asNumber`, `format`, and `convert` when `precision` provided or defaults applied.
- Default decimals: 3; callers can set `decimals: 0` for whole-number cooking use cases or higher (e.g., 4–6) for engineering.

## Formatting & Parsing
- `format` supports `unitLabel` variants: symbol (`°F`), name (`Fahrenheit`), or none (numeric only).
- `parse` accepts forms like `"32F"`, `"32 F"`, `"32 °F"`, `"100 celsius"`, applies normalization, and respects `defaultUnit` when no unit is present.

## Domain Overlays (planned)
- Ship as opt-in modules to keep core lean and tree-shakeable:
  - Cooking/Baking: oven presets, proofing/fermentation ranges, sugar stages, chocolate temper ranges.
  - Engineering/Materials: common process ranges (annealing, tempering steel, solder reflow).
  - Extended Units: historical/engineering scales if requested.
- Overlays provide data as labeled points/ranges plus helpers to map values into a requested unit (e.g., `toUnit`, `rangesToUnit`).
