import type { PrecisionOptions, Unit } from "../index";
import { convert } from "../index";

export type TemperaturePoint = {
  label: string;
  value: number;
  unit: Unit;
  note?: string;
};

export type TemperatureRange = {
  label: string;
  min: number;
  max: number;
  unit: Unit;
  note?: string;
};

export type BoilingPointOptions = {
  elevationUnit?: ElevationUnit;
  unit?: Unit;
  precision?: PrecisionOptions;
  pressureKPa?: number;
};

type ElevationUnit = "meters" | "feet";

export type EnvModifiers = {
  pressureKPa?: number;
  elevationMeters?: number;
  elevationFeet?: number;
};

export type AdjustTemperatureKind = "boiling" | "sugarStage";

export type AdjustedTemp = {
  base: number;
  adjusted: number;
  unit: Unit;
  delta: number;
  reason: string;
};

const P0_KPA = 101.325;
const KPA_TO_MMHG = 7.50062;
const ANTOINE_A = 8.07131;
const ANTOINE_B = 1730.63;
const ANTOINE_C = 233.426;
const METERS_PER_FOOT = 0.3048;

export const ovenPresets: TemperaturePoint[] = [
  { label: "low slow bake", value: 325, unit: "fahrenheit", note: "gentle bake/roast" },
  { label: "standard bake", value: 350, unit: "fahrenheit", note: "most recipes" },
  { label: "roast", value: 400, unit: "fahrenheit", note: "browning meats/veg" },
  { label: "high roast", value: 425, unit: "fahrenheit", note: "fast browning" },
  { label: "pizza stone", value: 500, unit: "fahrenheit", note: "flatbreads/pizza" },
  { label: "broil", value: 525, unit: "fahrenheit", note: "top-heat finishing" }
];

export const bakingInternal: TemperatureRange[] = [
  { label: "lean bread crumb set", min: 200, max: 210, unit: "fahrenheit" },
  { label: "enriched bread crumb set", min: 190, max: 200, unit: "fahrenheit" },
  { label: "sandwich loaf", min: 195, max: 205, unit: "fahrenheit", note: "tight crumb" },
  { label: "cake set", min: 205, max: 210, unit: "fahrenheit" },
  { label: "custard set", min: 170, max: 180, unit: "fahrenheit" },
  { label: "cheesecake set", min: 150, max: 160, unit: "fahrenheit" },
  { label: "pie filling set", min: 175, max: 185, unit: "fahrenheit" }
];

export const proofingRanges: TemperatureRange[] = [
  { label: "cool proof", min: 68, max: 72, unit: "fahrenheit", note: "long ferment" },
  { label: "standard proof", min: 75, max: 82, unit: "fahrenheit", note: "balanced rise" },
  { label: "warm proof", min: 82, max: 90, unit: "fahrenheit", note: "fast rise, watch flavor" }
];

export const doughHandling: TemperaturePoint[] = [
  { label: "autolyse water", value: 75, unit: "fahrenheit", note: "gentle gluten dev" },
  { label: "cold ferment mix", value: 68, unit: "fahrenheit", note: "long bulk target" },
  { label: "bagel mix", value: 62, unit: "fahrenheit", note: "NY-style chew" },
  { label: "lamination butter ready", value: 60, unit: "fahrenheit", note: "plastic but firm" },
  { label: "lamination butter risky", value: 70, unit: "fahrenheit", note: "watch smearing" }
];

export const sugarStages: TemperatureRange[] = [
  { label: "thread", min: 223, max: 235, unit: "fahrenheit" },
  { label: "soft ball", min: 235, max: 245, unit: "fahrenheit" },
  { label: "firm ball", min: 245, max: 250, unit: "fahrenheit" },
  { label: "hard ball", min: 250, max: 265, unit: "fahrenheit" },
  { label: "soft crack", min: 270, max: 290, unit: "fahrenheit" },
  { label: "hard crack", min: 295, max: 310, unit: "fahrenheit" },
  { label: "caramel", min: 320, max: 350, unit: "fahrenheit" }
];

export const chocolateTemper: TemperatureRange[] = [
  { label: "dark temper", min: 88, max: 90, unit: "fahrenheit" },
  { label: "milk temper", min: 86, max: 88, unit: "fahrenheit" },
  { label: "white temper", min: 82, max: 84, unit: "fahrenheit" }
];

export const lowHeatRanges: TemperatureRange[] = [
  { label: "dehydrate", min: 125, max: 145, unit: "fahrenheit", note: "fruit/veg drying" },
  { label: "smoke low", min: 200, max: 225, unit: "fahrenheit", note: "low-and-slow BBQ" },
  { label: "sous vide poultry", min: 145, max: 150, unit: "fahrenheit", note: "food safety window" },
  { label: "sous vide beef", min: 129, max: 135, unit: "fahrenheit", note: "medium-rare range" }
];

export const proteinSafety: TemperatureRange[] = [
  { label: "rare steak", min: 120, max: 129, unit: "fahrenheit" },
  { label: "medium-rare steak", min: 129, max: 135, unit: "fahrenheit" },
  { label: "medium steak", min: 135, max: 145, unit: "fahrenheit" },
  { label: "pork tenderloin", min: 140, max: 145, unit: "fahrenheit", note: "carryover to 145+" },
  { label: "poultry thigh", min: 170, max: 175, unit: "fahrenheit", note: "collagen breakdown" },
  { label: "poultry breast pull", min: 157, max: 162, unit: "fahrenheit", note: "juicy if rested" },
  { label: "fish flaky", min: 125, max: 135, unit: "fahrenheit" },
  { label: "egg custard safe", min: 170, max: 180, unit: "fahrenheit" }
];

export const browningPoints: TemperatureRange[] = [
  { label: "milk solids brown", min: 220, max: 250, unit: "fahrenheit", note: "brown butter" },
  { label: "maillard starts", min: 285, max: 330, unit: "fahrenheit" },
  { label: "sucrose caramel", min: 320, max: 350, unit: "fahrenheit" }
];

export const beverageRanges: TemperatureRange[] = [
  { label: "green tea", min: 160, max: 180, unit: "fahrenheit" },
  { label: "oolong tea", min: 185, max: 195, unit: "fahrenheit" },
  { label: "black tea", min: 200, max: 205, unit: "fahrenheit" },
  { label: "pour over bloom", min: 200, max: 205, unit: "fahrenheit", note: "coffee" },
  { label: "keep warm", min: 140, max: 165, unit: "fahrenheit", note: "buffet/safe holding" }
];

export function toUnit(points: TemperaturePoint[], unit: Unit) {
  return points.map((p) => ({
    ...p,
    value: convert(p.value, p.unit, unit, { onError: "null" }) ?? NaN,
    unit
  }));
}

export function rangesToUnit(ranges: TemperatureRange[], unit: Unit) {
  return ranges.map((r) => ({
    ...r,
    min: convert(r.min, r.unit, unit, { onError: "null" }) ?? NaN,
    max: convert(r.max, r.unit, unit, { onError: "null" }) ?? NaN,
    unit
  }));
}

export function boilingPointAtElevation(elevation: number, opts: BoilingPointOptions = {}) {
  const pressureKPa =
    opts.pressureKPa ??
    pressureFromElevation(
      opts.elevationUnit === "feet" ? elevation * METERS_PER_FOOT : elevation
    );
  return boilingPointAtPressure(pressureKPa, opts.unit ?? "celsius", opts.precision);
}

export function boilingPointAtPressure(
  pressureKPa: number,
  unit: Unit = "celsius",
  precision?: PrecisionOptions
) {
  const boilingC = boilingFromPressureC(pressureKPa);
  const converted = convert(boilingC, "celsius", unit, {
    precision,
    onError: "throw"
  });
  return converted ?? NaN;
}

export function findRangesContaining(value: number, unit: Unit, ranges: TemperatureRange[]) {
  return ranges.filter((range) => {
    const inUnit = convert(value, unit, range.unit, { onError: "null" });
    if (inUnit === null) return false;
    return inUnit >= range.min && inUnit <= range.max;
  });
}

export type NearestPreset = {
  preset: TemperaturePoint;
  delta: number;
  deltaUnit: Unit;
};

export function nearestPreset(
  value: number,
  unit: Unit,
  presets: TemperaturePoint[]
): NearestPreset | null {
  let best: NearestPreset | null = null;
  presets.forEach((preset) => {
    const inPresetUnit = convert(value, unit, preset.unit, { onError: "null" });
    if (inPresetUnit === null) return;
    const delta = inPresetUnit - preset.value;
    if (!best || Math.abs(delta) < Math.abs(best.delta)) {
      best = { preset, delta, deltaUnit: preset.unit };
    }
  });
  return best;
}

export function adjustTemperature(
  value: number,
  unit: Unit,
  kind: AdjustTemperatureKind,
  mods: EnvModifiers = {},
  opts: { precision?: PrecisionOptions; returnUnit?: Unit } = {}
): AdjustedTemp {
  const outUnit = opts.returnUnit ?? unit;
  const base = convert(value, unit, outUnit, { onError: "throw", precision: opts.precision }) ?? NaN;
  const pressure = resolvePressure(mods);
  const boiling = boilingPointAtPressure(pressure, outUnit, opts.precision);
  const seaLevelBoiling = convert(100, "celsius", outUnit, { onError: "throw" }) ?? NaN;
  const delta = boiling - seaLevelBoiling;

  if (kind === "boiling" || kind === "sugarStage") {
    return {
      base,
      adjusted: base + delta,
      unit: outUnit,
      delta,
      reason:
        kind === "boiling"
          ? "Boiling point adjusted for elevation/pressure"
          : "Sugar stage adjusted for elevation/pressure"
    };
  }

  return { base, adjusted: base, unit: outUnit, delta: 0, reason: "Unchanged" };
}

function resolvePressure(mods: EnvModifiers): number {
  if (mods.pressureKPa && mods.pressureKPa > 0) return mods.pressureKPa;
  const elevationMeters =
    typeof mods.elevationMeters === "number"
      ? mods.elevationMeters
      : typeof mods.elevationFeet === "number"
      ? mods.elevationFeet * METERS_PER_FOOT
      : 0;
  return pressureFromElevation(elevationMeters);
}

function pressureFromElevation(elevationMeters: number): number {
  const h = elevationMeters;
  const factor = 1 - 2.25577e-5 * h;
  return factor > 0 ? P0_KPA * Math.pow(factor, 5.2559) : P0_KPA;
}

function boilingFromPressureC(pressureKPa: number): number {
  if (pressureKPa <= 0) return NaN;
  const pressureMmHg = pressureKPa * KPA_TO_MMHG;
  const log10P = Math.log10(pressureMmHg);
  return ANTOINE_B / (ANTOINE_A - log10P) - ANTOINE_C;
}
