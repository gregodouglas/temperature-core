export type Unit = "celsius" | "fahrenheit" | "kelvin" | "rankine";
export type ErrorMode = "throw" | "null";

export type PrecisionOptions = {
  decimals?: number | null;
  trailingZeros?: boolean;
  mode?: "round" | "none";
};

export type FormatOptions = PrecisionOptions & {
  unit?: Unit;
  unitLabel?: "symbol" | "name" | "none";
  raw?: boolean;
};

export type ToOptions = {
  precision?: PrecisionOptions;
  onError?: ErrorMode;
};

export type AsNumberOptions = {
  precision?: PrecisionOptions;
  onError?: ErrorMode;
};

export type ParseOptions = {
  defaultUnit?: Unit;
  onError?: ErrorMode;
};

const DEFAULT_DECIMALS = 3;
const DEFAULT_ERROR_MODE: ErrorMode = "throw";
const DEFAULT_TOLERANCE = 1e-9;
const ABSOLUTE_ZERO_K = 0;
const DEFAULT_PRECISION: PrecisionOptions = { mode: "none" };

type UnitAliasMap = Record<string, Unit>;

const UNIT_ALIASES: UnitAliasMap = {
  c: "celsius",
  "°c": "celsius",
  celsius: "celsius",
  degc: "celsius",
  f: "fahrenheit",
  "°f": "fahrenheit",
  fahrenheit: "fahrenheit",
  degf: "fahrenheit",
  k: "kelvin",
  kelvin: "kelvin",
  r: "rankine",
  "°r": "rankine",
  rankine: "rankine"
};

export class Temperature {
  private constructor(private readonly kelvin: number) {}

  /**
   * Create a temperature from Celsius (exact internal Kelvin).
   * @throws Error on invalid or below absolute-zero input.
   */
  static fromCelsius(value: number): Temperature {
    return new Temperature(toKelvin(value, "celsius"));
  }

  /**
   * Create a temperature from Fahrenheit (exact internal Kelvin).
   * @throws Error on invalid or below absolute-zero input.
   */
  static fromFahrenheit(value: number): Temperature {
    return new Temperature(toKelvin(value, "fahrenheit"));
  }

  /**
   * Create a temperature from Kelvin (exact internal Kelvin).
   * @throws Error on invalid or below absolute-zero input.
   */
  static fromKelvin(value: number): Temperature {
    return new Temperature(toKelvin(value, "kelvin"));
  }

  /**
   * Create a temperature from Rankine (exact internal Kelvin).
   * @throws Error on invalid or below absolute-zero input.
   */
  static fromRankine(value: number): Temperature {
    return new Temperature(toKelvin(value, "rankine"));
  }

  /**
   * Parse a string temperature. Accepts numeric value + optional unit or a defaultUnit.
   * Respects onError: throw (default) or null; rejects non-finite numbers.
   */
  static parse(input: string, opts: ParseOptions = {}): Temperature | null {
    const onError = opts.onError ?? DEFAULT_ERROR_MODE;
    return withErrorHandling(onError, () => {
      const trimmed = input.trim();
      const parsed = parseValueAndUnit(trimmed);
      const unit =
        normalizeUnit(parsed.unitPart) ??
        (opts.defaultUnit ? opts.defaultUnit : null);

      if (!unit) throw new Error("Unknown or missing unit");

      return Temperature.fromUnit(parsed.value, unit);
    });
  }

  static fromUnit(value: number, unit: Unit): Temperature {
    return new Temperature(toKelvin(value, unit));
  }

  /**
   * Convert to another unit, keeping internal Kelvin exact; rounding applied per precision (default none).
   */
  to(unit: Unit, opts: ToOptions = {}): Temperature {
    const precision = normalizePrecision(opts.precision);
    const valueInUnit = fromKelvin(this.kelvin, unit);
    const rounded = applyPrecision(valueInUnit, precision);
    return Temperature.fromUnit(rounded, unit);
  }

  /**
   * Get numeric value in a unit with optional precision (defaults to rounding to DEFAULT_DECIMALS).
   */
  asNumber(unit: Unit, opts: AsNumberOptions = {}): number | null {
    const onError = opts.onError ?? DEFAULT_ERROR_MODE;
    return withErrorHandling(onError, () => {
      const precision = normalizePrecision(opts.precision, {
        fallbackDecimals: DEFAULT_DECIMALS,
        defaultMode: "round"
      });
      const value = fromKelvin(this.kelvin, unit);
      return applyPrecision(value, precision);
    });
  }

  /**
   * Format value with optional unit label and precision. Trailing zeros and rounding controlled by precision.
   */
  format(opts: FormatOptions = {}): string {
    const unit = opts.unit ?? "celsius";
    const precision = normalizePrecision(
      {
        decimals: opts.raw ? null : opts.decimals,
        trailingZeros: opts.raw ? false : opts.trailingZeros,
        mode: opts.raw ? "none" : opts.mode
      },
      { fallbackDecimals: DEFAULT_DECIMALS, defaultMode: "round" }
    );
    const label = opts.unitLabel ?? "symbol";

    const value = fromKelvin(this.kelvin, unit);
    const rounded = applyPrecision(value, precision);
    const numeric = typeof rounded === "number" ? rounded.toString() : rounded;

    const unitLabel =
      label === "none"
        ? ""
        : label === "name"
        ? ` ${unit}`
        : ` ${unitSymbol(unit)}`;

    return `${numeric}${unitLabel}`;
  }

  /**
   * Add a delta (default in Celsius). Guards non-finite and absolute-zero violations.
   */
  add(delta: number, unit: Unit = "celsius"): Temperature {
    const deltaK = toKelvinDelta(delta, unit);
    const nextK = this.kelvin + deltaK;
    if (!isFiniteNumber(nextK) || nextK < ABSOLUTE_ZERO_K) {
      throw new Error("Resulting temperature below absolute zero or invalid");
    }
    return new Temperature(nextK);
  }

  /**
   * Subtract a delta (default in Celsius). Guards non-finite and absolute-zero violations.
   */
  subtract(delta: number, unit: Unit = "celsius"): Temperature {
    const deltaK = toKelvinDelta(delta, unit);
    const nextK = this.kelvin - deltaK;
    if (!isFiniteNumber(nextK) || nextK < ABSOLUTE_ZERO_K) {
      throw new Error("Resulting temperature below absolute zero or invalid");
    }
    return new Temperature(nextK);
  }

  /**
   * Exact internal Kelvin value (no rounding).
   */
  asKelvin(): number {
    return this.kelvin;
  }

  /**
   * Primitive numeric value (Kelvin) for arithmetic coercion.
   */
  valueOf(): number {
    return this.kelvin;
  }

  /**
   * JSON serialization (Kelvin).
   */
  toJSON(): number {
    return this.kelvin;
  }

  [Symbol.toPrimitive](hint: string) {
    if (hint === "number") return this.kelvin;
    return `${this.kelvin}K`;
  }

  /**
   * Equality with tolerance in any unit (default tolerance small). Throws on unknown units.
   */
  equals(other: Temperature | number, tolerance = DEFAULT_TOLERANCE, unit: Unit = "celsius") {
    const otherKelvin =
      other instanceof Temperature ? other.kelvin : toKelvin(other, unit);
    const tolK = toKelvinDelta(tolerance, unit);
    return Math.abs(this.kelvin - otherKelvin) <= tolK;
  }

  /**
   * Clamp to [min, max] in a given unit. Throws on invalid input or unknown unit.
   */
  clamp(min: Temperature | number, max: Temperature | number, unit: Unit = "celsius") {
    const minK = min instanceof Temperature ? min.kelvin : toKelvin(min, unit);
    const maxK = max instanceof Temperature ? max.kelvin : toKelvin(max, unit);
    const low = Math.min(minK, maxK);
    const high = Math.max(minK, maxK);
    const clamped = Math.min(Math.max(this.kelvin, low), high);
    return new Temperature(clamped);
  }

  /**
   * Check if within [min, max] in a given unit. Throws on invalid input or unknown unit.
   */
  inRange(min: Temperature | number, max: Temperature | number, unit: Unit = "celsius") {
    const minK = min instanceof Temperature ? min.kelvin : toKelvin(min, unit);
    const maxK = max instanceof Temperature ? max.kelvin : toKelvin(max, unit);
    const low = Math.min(minK, maxK);
    const high = Math.max(minK, maxK);
    return this.kelvin >= low && this.kelvin <= high;
  }
}

  /**
   * Convert a numeric value between units. Rounds per precision (default decimals=DEFAULT_DECIMALS).
   * onError: throw (default) or null.
   */
export function convert(
  value: number,
  from: Unit | string,
  to: Unit,
  opts: { precision?: PrecisionOptions; onError?: ErrorMode } = {}
): number | null {
  const onError = opts.onError ?? DEFAULT_ERROR_MODE;
  return withErrorHandling(onError, () => {
    const precision = normalizePrecision(opts.precision);
    const normalized = normalizeUnit(from);
    if (!normalized) throw new Error("Unknown unit");
    const kelvin = toKelvin(value, normalized);
    const result = fromKelvin(kelvin, to);
    return applyPrecision(result, precision);
  });
}

export function normalizeUnit(input: string | Unit): Unit | null {
  if (!input) return null;
  const key = input.toString().trim().toLowerCase().replace(/\s+/g, "");
  const cleaned = key.replace(/^(deg)/, "").replace(/^°/, "");
  return UNIT_ALIASES[cleaned] ?? UNIT_ALIASES[key] ?? null;
}

/**
 * Check if a unit string/alias is valid.
 */
export function isValidUnit(input: string | Unit): boolean {
  return normalizeUnit(input) !== null;
}

/**
 * Round a value to decimals. If trailingZeros, returns fixed string. Throws on non-finite.
 */
export function round(
  value: number,
  decimals: number = DEFAULT_DECIMALS,
  trailingZeros = false
): number | string {
  assertFinite(value, "Invalid number");
  if (trailingZeros) return value.toFixed(decimals);
  return applyRounding(value, decimals);
}

function withErrorHandling<T>(mode: ErrorMode, fn: () => T): T | null {
  try {
    return fn();
  } catch (err) {
    return handleError(null, mode, err instanceof Error ? err.message : "Invalid input");
  }
}

function unitSymbol(unit: Unit): string {
  switch (unit) {
    case "celsius":
      return "°C";
    case "fahrenheit":
      return "°F";
    case "kelvin":
      return "K";
    case "rankine":
      return "°R";
    default:
      return unit;
  }
}

function applyRounding(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function applyPrecision(value: number, precision: PrecisionOptions): number | string {
  assertFinite(value, "Invalid number");
  if (precision.mode === "none" || precision.decimals === null) return value;
  const decimals = precision.decimals ?? DEFAULT_DECIMALS;
  if (precision.trailingZeros) return value.toFixed(decimals);
  return applyRounding(value, decimals);
}

function handleError<T>(fallback: T, mode: ErrorMode, message: string): T {
  if (mode === "throw") {
    throw new Error(message);
  }
  return fallback;
}

function toKelvin(value: number, unit: Unit): number {
  assertFinite(value, "Invalid temperature value");
  const normalized = normalizeUnit(unit);
  if (!normalized) throw new Error("Unknown unit");
  let kelvin: number;
  switch (normalized) {
    case "celsius":
      kelvin = value + 273.15;
      break;
    case "fahrenheit":
      kelvin = (value - 32) * (5 / 9) + 273.15;
      break;
    case "kelvin":
      kelvin = value;
      break;
    case "rankine":
      kelvin = value * (5 / 9);
      break;
    default:
      throw new Error("Unknown unit");
  }
  if (kelvin < ABSOLUTE_ZERO_K) {
    throw new Error("Value below absolute zero");
  }
  return kelvin;
}

function fromKelvin(kelvin: number, unit: Unit): number {
  assertFinite(kelvin, "Invalid temperature value");
  switch (unit) {
    case "celsius":
      return kelvin - 273.15;
    case "fahrenheit":
      return (kelvin - 273.15) * (9 / 5) + 32;
    case "kelvin":
      return kelvin;
    case "rankine":
      return kelvin * (9 / 5);
    default:
      throw new Error("Unknown unit");
  }
}

function toKelvinDelta(value: number, unit: Unit): number {
  assertFinite(value, "Invalid temperature delta");
  switch (unit) {
    case "celsius":
    case "kelvin":
      return value;
    case "fahrenheit":
      return value * (5 / 9);
    case "rankine":
      return value * (5 / 9);
    default:
      throw new Error("Unknown unit");
  }
}

function isFiniteNumber(value: number): boolean {
  return typeof value === "number" && Number.isFinite(value);
}

function assertFinite(value: number, message: string): number {
  if (!isFiniteNumber(value)) throw new Error(message);
  return value;
}

type PrecisionDefaults = {
  fallbackDecimals?: number;
  defaultMode?: "round" | "none";
};

function normalizePrecision(
  precision?: PrecisionOptions,
  defaults?: PrecisionDefaults
): PrecisionOptions {
  const mode = precision?.mode ?? defaults?.defaultMode ?? DEFAULT_PRECISION.mode;
  const decimals =
    precision?.decimals === null
      ? null
      : precision?.decimals !== undefined
      ? precision.decimals
      : defaults?.fallbackDecimals;
  const trailingZeros = precision?.trailingZeros ?? false;

  if (mode === "round" && decimals === null) {
    throw new Error("Precision decimals cannot be null when mode is round");
  }

  return {
    mode,
    decimals: decimals ?? (mode === "round" ? DEFAULT_DECIMALS : null),
    trailingZeros
  };
}

function parseValueAndUnit(input: string): { value: number; unitPart: string } {
  const match = input.match(/^([-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?)(.*)$/i);
  if (!match) throw new Error("Invalid temperature input");
  const value = Number(match[1]);
  assertFinite(value, "Invalid temperature input");
  const unitPart = match[2]?.trim() ?? "";
  return { value, unitPart };
}
