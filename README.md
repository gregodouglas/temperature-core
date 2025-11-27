# Temperature Core (TypeScript)

TypeScript-first temperature utilities for browsers (React/Next) and Node. Clean conversions, predictable rounding when you ask for it, and optional domain overlays (cooking, engineering).

## Status

- Implementation is TypeScript-first.
- npm name will be `temperature-core` when published.

## Features

- Immutable `Temperature` value object with factories and arithmetic helpers. Internal storage stays in Kelvin with no rounding loss; rounding is opt-in on outputs.
- Tree-shakeable pure utilities (`convert`, `round`, `normalizeUnit`, `isValidUnit`).
- Flexible error modes (`throw` by default, `null` optional) and configurable precision.
- Opt-in overlays for cooking/engineering ranges; zero runtime deps.

## Install (placeholder)

```sh
npm install temperature-core
```

## Quickstart

```ts
import { Temperature, convert } from "temperature-core";

const oven = Temperature.fromFahrenheit(350);
const inC = oven.asNumber("celsius"); // ~176.667 (3 decimals default)
const display = oven.format({ unitLabel: "symbol", decimals: 0 }); // "350 °F"
const exactKelvin = oven.asKelvin(); // internal exact value
const rawF = oven.format({ unit: "fahrenheit", raw: true }); // unrounded string

// Pure function alternative (no rounding by default)
const k = convert(25, "celsius", "kelvin"); // 298.15
```

## API (implemented)

| Surface | Notes |
| --- | --- |
| `Temperature` factories | `fromCelsius` · `fromFahrenheit` · `fromKelvin` · `fromRankine` · `parse` · `fromUnit`. Internally stores Kelvin. |
| Methods | `to` · `asNumber` · `format` · `add` · `subtract` · `equals` · `clamp` · `inRange`. |
| Utilities | `convert` · `normalizeUnit` · `isValidUnit` · `round`. |
| Units | `celsius` · `fahrenheit` · `kelvin` · `rankine`; aliases: `c`, `f`, `k`, `r`, `°c`, `°f`, `°r`. |

**Behavior defaults**

- Error handling: `throw` by default; per-call `onError: "null"`.
- Precision: internal full precision; output rounding is opt-in. `convert` defaults to no rounding; `format`/`asNumber` default to decimals=3 but can set `mode: "none"`, `decimals: null`, or `raw: true` to bypass. `format` supports trailing zeros and unit labels (`symbol`, `name`, `none`).
- Equality: default tolerance `1e-9` in target unit; override per call.

## Usage patterns

- Accuracy-first: keep internal Kelvin exact, round only for presentation. Use `precision: { mode: "none" }` or `raw: true` when you need full precision.
- Error handling: default throws; use `onError: "null"` for tolerant paths (e.g., user input).
- Aliases: unit normalization accepts `c|f|k|r`, symbols (`°c`), and `degc/degf`.
- Arithmetic: `add`/`subtract` guard absolute zero; `equals` takes a tolerance and unit.
- Formatting: `format` supports `unitLabel: "symbol" | "name" | "none"` and trailing zeros.

## Overlays (opt-in)

- Cooking/Baking: oven presets, low-heat/sous-vide/smoke ranges, proofing, sugar stages, chocolate temper ranges, baking internal temps, altitude-aware boiling helper, and preset/range lookup utilities.
- Engineering/Materials: solder reflow, annealing/tempering, solution treating, sterilization, glass transition, cryogenic storage.
- Extended units (historical/engineering) may follow as a separate module.

```ts
import { ovenPresets, rangesToUnit as cookToUnit } from "temperature-core/overlays/cooking";
import { processRanges, rangesToUnit as engToUnit } from "temperature-core/overlays/engineering";

const ovenInC = cookToUnit(ovenPresets, "celsius");
const reflowF = engToUnit(processRanges.filter(r => r.label.includes("solder")), "fahrenheit");

// Altitude-aware boiling and sugar stage adjustment
import { boilingPointAtElevation, adjustTemperature } from "temperature-core/overlays/cooking";

const boilingAt5kFt = boilingPointAtElevation(5000, { elevationUnit: "feet", unit: "fahrenheit" }); // ~203°F
const softBallAdjusted = adjustTemperature(240, "fahrenheit", "sugarStage", { elevationFeet: 5000 });
// softBallAdjusted.adjusted ~231°F (delta accounts for lower boiling point)
```

## Examples & Playground

- Node: `npm run build && node examples/node/basic.mjs`
- Browser playground: `npm run build && npm run playground`, then open the logged URL. Theme toggle (light/dark) with high-contrast focus styles for accessibility.

## Scripts

- `npm run build` — tsup build (ESM+CJS+types) including overlays.
- `npm run dev` — tsup watch.
- `npm run test` — vitest.
- `npm run lint` — eslint.
- `npm run playground` — serve the browser playground locally.

## Contributing

- See `CONTRIBUTING.md` for contributor guidelines and project practices.
