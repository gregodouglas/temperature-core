import { describe, expect, it } from "vitest";
import { Temperature, convert, normalizeUnit, isValidUnit, round } from "../src/index";
import {
  bakingInternal,
  boilingPointAtElevation,
  boilingPointAtPressure,
  adjustTemperature,
  findRangesContaining,
  nearestPreset,
  ovenPresets,
  rangesToUnit as cookRangesToUnit,
  sugarStages,
  toUnit as cookToUnit
} from "../src/overlays/cooking";
import { processRanges, rangesToUnit as engToUnit } from "../src/overlays/engineering";

describe("convert utility", () => {
  it("converts celsius to fahrenheit", () => {
    expect(convert(0, "celsius", "fahrenheit")).toBeCloseTo(32);
    expect(convert(100, "celsius", "fahrenheit")).toBeCloseTo(212);
  });

  it("converts across unit pairs with no rounding by default", () => {
    const pairs: [number, string, string, number][] = [
      [300, "kelvin", "celsius", 26.85],
      [32, "fahrenheit", "celsius", 0],
      [491.67, "rankine", "kelvin", 273.15]
    ];
    pairs.forEach(([v, from, to, expected]) => {
      const result = convert(v, from as any, to as any);
      expect(result).toBeCloseTo(expected, 6);
    });
  });

  it("honors alias units", () => {
    expect(convert(0, "c", "kelvin")).toBeCloseTo(273.15);
    expect(convert(491.67, "r", "celsius")).toBeCloseTo(0, 3);
  });

  it("returns null on invalid unit when onError=null", () => {
    expect(convert(0, "unknown" as any, "celsius", { onError: "null" })).toBeNull();
  });

  it("rounds when requested via precision", () => {
    const rounded = convert(0.123456, "celsius", "fahrenheit", {
      precision: { mode: "round", decimals: 2 }
    });
    expect(rounded).toBeCloseTo(32.22, 2);
  });

  it("throws on invalid unit by default", () => {
    expect(() => convert(0, "unknown" as any, "celsius")).toThrow();
  });

  it("guards absolute zero", () => {
    expect(() => convert(-274, "celsius", "kelvin")).toThrow();
    expect(convert(-274, "celsius", "kelvin", { onError: "null" })).toBeNull();
  });

  it("handles large magnitudes without overflow", () => {
    const result = convert(1_000_000, "kelvin", "rankine", { precision: { mode: "none" } });
    expect(result).toBeCloseTo(1_800_000, 0);
  });

  it("rounds with trailing zeros when requested", () => {
    const result = convert(0.1, "celsius", "kelvin", {
      precision: { mode: "round", decimals: 2, trailingZeros: true }
    });
    expect(result).toBe("273.25");
  });
});

describe("Temperature class", () => {
  it("creates from fahrenheit and converts to celsius", () => {
    const t = Temperature.fromFahrenheit(32);
    expect(t.asNumber("celsius")).toBeCloseTo(0);
  });

  it("preserves exact Kelvin through to() when no rounding", () => {
    const t = Temperature.fromCelsius(12.3456);
    const converted = t.to("fahrenheit", { precision: { mode: "none" } });
    expect(converted.asKelvin()).toBeCloseTo(t.asKelvin());
  });

  it("formats with symbol and decimals", () => {
    const t = Temperature.fromCelsius(100);
    expect(t.format({ unit: "fahrenheit", decimals: 0 })).toBe("212 °F");
  });

  it("supports trailing zeros formatting", () => {
    const t = Temperature.fromCelsius(0);
    expect(t.format({ unit: "kelvin", decimals: 2, trailingZeros: true })).toBe("273.15 K");
  });

  it("formats without unit label", () => {
    const t = Temperature.fromCelsius(25);
    expect(t.format({ unit: "celsius", decimals: 1, unitLabel: "none", trailingZeros: true })).toBe(
      "25.0"
    );
  });

  it("formats raw without rounding and supports unit labels", () => {
    const t = Temperature.fromCelsius(0.1234);
    const raw = t.format({ unit: "celsius", raw: true, unitLabel: "symbol" });
    expect(raw.startsWith("0.1234")).toBe(true);
  });

  it("honors precision mode none (no rounding) in convert and to()", () => {
    const raw = Temperature.fromCelsius(0.123456);
    const noRound = raw.asNumber("celsius", { precision: { mode: "none" } });
    expect(noRound).toBeCloseTo(0.123456, 6);

    const converted = convert(0.123456, "celsius", "fahrenheit", {
      precision: { mode: "none" }
    });
    expect(converted).toBeCloseTo(32.2222208, 7);
  });

  it("throws on invalid precision combination", () => {
    expect(() =>
      convert(1, "celsius", "fahrenheit", { precision: { mode: "round", decimals: null } })
    ).toThrow();
  });

  it("throws on invalid numbers and absolute zero in constructors and add/subtract", () => {
    expect(() => Temperature.fromKelvin(NaN)).toThrow();
    expect(() => Temperature.fromCelsius(-9999)).toThrow(); // below absolute zero
    const t = Temperature.fromCelsius(0);
    expect(() => t.subtract(1000, "kelvin")).toThrow();
  });

  it("adds and subtracts deltas", () => {
    const t = Temperature.fromCelsius(25);
    expect(t.add(5).asNumber("celsius")).toBeCloseTo(30);
    expect(t.subtract(10).asNumber("celsius")).toBeCloseTo(15);
  });

  it("exposes exact Kelvin via asKelvin/valueOf/toJSON", () => {
    const t = Temperature.fromCelsius(0);
    const k = t.asKelvin();
    expect(k).toBeCloseTo(273.15);
    expect(Number(t)).toBeCloseTo(273.15);
    expect(t.toJSON()).toBeCloseTo(273.15);
  });

  it("adds deltas in fahrenheit scale", () => {
    const t = Temperature.fromCelsius(25);
    expect(t.add(10, "fahrenheit").asNumber("celsius")).toBeCloseTo(30.556, 3);
  });

  it("compares with tolerance", () => {
    const t1 = Temperature.fromCelsius(0);
    const t2 = Temperature.fromCelsius(0.0000004);
    expect(t1.equals(t2, 1e-6)).toBe(true);
  });

  it("clamps and checks range", () => {
    const t = Temperature.fromCelsius(50);
    const clamped = t.clamp(0, 25);
    expect(clamped.asNumber("celsius")).toBeCloseTo(25);
    expect(t.inRange(40, 60)).toBe(true);
  });

  it("handles reversed clamp bounds", () => {
    const t = Temperature.fromCelsius(10);
    const clamped = t.clamp(20, 0);
    expect(clamped.asNumber("celsius")).toBeCloseTo(10);
  });

  it("equals respects tolerance across units", () => {
    const t = Temperature.fromCelsius(0);
    const t2 = Temperature.fromFahrenheit(32.00009);
    expect(t.equals(t2, 1e-4, "fahrenheit")).toBe(true);
    expect(t.equals(t2, 1e-6, "fahrenheit")).toBe(false);
  });
});

describe("parsing and validation", () => {
  it("parses string with symbol", () => {
    const t = Temperature.parse("32°F");
    expect(t?.asNumber("celsius")).toBeCloseTo(0);
  });

  it("parses string with default unit", () => {
    const t = Temperature.parse("100", { defaultUnit: "celsius" });
    expect(t?.asNumber("kelvin")).toBeCloseTo(373.15);
  });

  it("parses with alias and coercion", () => {
    const t = Temperature.parse("300 k", { onError: "null" });
    expect(t?.asNumber("celsius")).toBeCloseTo(26.85, 2);
  });

  it("parses deg prefixes and mixed case", () => {
    const t = Temperature.parse("68 degF");
    expect(t?.asNumber("celsius")).toBeCloseTo(20, 0);
  });

  it("returns null on parse error when requested", () => {
    const t = Temperature.parse("oops", { onError: "null" });
    expect(t).toBeNull();
  });

  it("rejects non-finite and missing unit", () => {
    expect(() => Temperature.parse("NaN C")).toThrow();
    expect(Temperature.parse("123", { onError: "null" })).toBeNull();
  });

  it("validates units", () => {
    expect(isValidUnit("°f")).toBe(true);
    expect(normalizeUnit("°f")).toBe("fahrenheit");
    expect(isValidUnit("foo")).toBe(false);
  });
});

describe("overlay scaffolding", () => {
  it("converts cooking presets to celsius", () => {
    const converted = cookToUnit(ovenPresets, "celsius");
    expect(converted.find((p) => p.label === "standard bake")?.value).toBeCloseTo(176.667, 3);
  });

  it("converts engineering ranges to fahrenheit", () => {
    const reflow = processRanges.find((r) => r.label.includes("solder"));
    expect(reflow).toBeDefined();
    const converted = engToUnit(processRanges, "fahrenheit");
    const solder = converted.find((r) => r.label.includes("solder"));
    expect(solder?.min).toBeCloseTo(446, 0);
  });
});

describe("cooking overlays", () => {
  it("finds sugar stage ranges containing a value", () => {
    const matches = findRangesContaining(238, "fahrenheit", sugarStages);
    expect(matches.some((m) => m.label === "soft ball")).toBe(true);
  });

  it("estimates boiling point at elevation", () => {
    const boiling = boilingPointAtElevation(1524, {
      elevationUnit: "meters",
      unit: "fahrenheit",
      precision: { decimals: 1 }
    });
    expect(boiling).toBeCloseTo(202.9, 1);
  });

  it("accepts elevation in feet for boiling point", () => {
    const boiling = boilingPointAtElevation(5000, {
      elevationUnit: "feet",
      unit: "fahrenheit",
      precision: { decimals: 1 }
    });
    expect(boiling).toBeCloseTo(202.9, 1);
  });

  it("computes boiling point from pressure override", () => {
    const boiling = boilingPointAtPressure(90, "celsius", { decimals: 2 });
    expect(boiling).toBeCloseTo(96.72, 2);
  });

  it("returns nearest oven preset with delta", () => {
    const nearest = nearestPreset(515, "fahrenheit", ovenPresets);
    expect(nearest?.preset.label).toBe("broil");
    expect(nearest?.delta).toBeCloseTo(-10);
    expect(nearest?.deltaUnit).toBe("fahrenheit");
  });

  it("converts baking internal ranges to celsius", () => {
    const converted = cookRangesToUnit(bakingInternal, "celsius");
    const cheesecake = converted.find((r) => r.label === "cheesecake set");
    expect(cheesecake?.min).toBeCloseTo(65.6, 1);
  });

  it("adjusts sugar stage for elevation", () => {
    const adjusted = adjustTemperature(240, "fahrenheit", "sugarStage", {
      elevationFeet: 5000
    });
    expect(adjusted.adjusted).toBeLessThan(240);
    expect(adjusted.adjusted).toBeCloseTo(231, 0);
    expect(adjusted.delta).toBeCloseTo(-9.1, 1);
    expect(adjusted.reason.toLowerCase()).toContain("sugar stage");
  });
});
