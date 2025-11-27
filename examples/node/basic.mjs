// Run after building the library: `npm run build && node examples/node/basic.mjs`
import { Temperature, convert } from "../../dist/index.mjs";

const oven = Temperature.fromFahrenheit(350);
console.log("Oven (C):", oven.asNumber("celsius")); // ~176.667
console.log("Oven formatted:", oven.format({ unitLabel: "symbol", decimals: 0 }));

const freezerK = convert(0, "fahrenheit", "kelvin"); // freezer example
console.log("Freezer (K):", freezerK);

const adjusted = oven.add(10, "fahrenheit").format({ unit: "celsius", decimals: 2 });
console.log("Oven +10°F in °C:", adjusted);
