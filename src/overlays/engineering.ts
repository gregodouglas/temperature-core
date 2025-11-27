import type { Unit } from "../index";
import { convert } from "../index";

export type TemperatureRange = {
  label: string;
  min: number;
  max: number;
  unit: Unit;
  note?: string;
};

export const processRanges: TemperatureRange[] = [
  { label: "lead-free solder reflow", min: 230, max: 250, unit: "celsius", note: "peak ramp" },
  { label: "annealing steel", min: 760, max: 925, unit: "celsius", note: "typical low-alloy" },
  { label: "tempering steel", min: 175, max: 315, unit: "celsius", note: "depends on alloy hardness target" },
  { label: "aluminum solution treat", min: 495, max: 530, unit: "celsius", note: "common 6xxx alloys" },
  { label: "autoclave sterilization", min: 121, max: 134, unit: "celsius", note: "steam sterilization" },
  { label: "glass transition (soda-lime)", min: 520, max: 575, unit: "celsius" },
  { label: "cryogenic LNG storage", min: -165, max: -150, unit: "celsius", note: "approximate range" }
];

export function rangesToUnit(ranges: TemperatureRange[], unit: Unit) {
  return ranges.map((r) => ({
    ...r,
    min: convert(r.min, r.unit, unit, { onError: "null" }) ?? NaN,
    max: convert(r.max, r.unit, unit, { onError: "null" }) ?? NaN,
    unit
  }));
}
