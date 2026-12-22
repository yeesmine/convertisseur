"use strict";

/* ---------- Data ---------- */

const linearUnit = (label, symbol, factor) => ({
  label,
  symbol,
  toBase: (value) => value * factor,
  fromBase: (base) => base / factor,
});

const CATEGORIES = {
  length: {
    label: "Longueur",
    units: {
      mm: linearUnit("Millimètre", "mm", 0.001),
      cm: linearUnit("Centimètre", "cm", 0.01),
      m: linearUnit("Mètre", "m", 1),
      km: linearUnit("Kilomètre", "km", 1000),
      in: linearUnit("Pouce", "in", 0.0254),
      mi: linearUnit("Mile", "mi", 1609.344),
    },
  },
  mass: {
    label: "Masse",
    units: {
      g: linearUnit("Gramme", "g", 0.001),
      kg: linearUnit("Kilogramme", "kg", 1),
      t: linearUnit("Tonne", "t", 1000),
      lb: linearUnit("Livre", "lb", 0.45359237),
    },
  },
  temperature: {
    label: "Température",
    // Temperature scales have an offset, so a single factor is not enough.
    units: {
      c: {
        label: "Celsius",
        symbol: "°C",
        toBase: (c) => c + 273.15,
        fromBase: (k) => k - 273.15,
      },
      f: {
        label: "Fahrenheit",
        symbol: "°F",
        toBase: (f) => ((f - 32) * 5) / 9 + 273.15,
        fromBase: (k) => ((k - 273.15) * 9) / 5 + 32,
      },
      k: linearUnit("Kelvin", "K", 1),
    },
  },
};

// Optional sign, digits with "," or "." as separator, optional exponent.
const NUMBER_PATTERN = /^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i;
// Absorbs floating-point noise, e.g. at absolute zero in Fahrenheit.
const TOLERANCE = 1e-9;

/* ---------- Logic (no DOM access) ---------- */

function parseValue(text) {
  const trimmed = text.trim();
  if (trimmed === "") {
    throw new Error("Saisissez une valeur.");
  }
  if (!NUMBER_PATTERN.test(trimmed)) {
    throw new Error("Saisissez un nombre valide, par exemple 12,5.");
  }
  return Number(trimmed.replace(",", "."));
}

function convert(value, fromUnit, toUnit) {
  const base = fromUnit.toBase(value);
  // In the three base units, a negative quantity is physically impossible.
  if (base < -TOLERANCE) {
    throw new Error("Valeur impossible : négative ou sous le zéro absolu.");
  }
  const result = toUnit.fromBase(base);
  if (!Number.isFinite(result)) {
    throw new Error("Ce nombre est trop grand.");
  }
  return result;
}

function formatNumber(number) {
  const size = Math.abs(number);
  const isExtreme = size >= 1e15 || (size > 0 && size < 1e-9);
  return new Intl.NumberFormat("fr-FR", {
    maximumSignificantDigits: 10,
    notation: isExtreme ? "scientific" : "standard",
  }).format(number);
}

/* ---------- Interface ---------- */

const form = document.querySelector("#converter");
const categorySelect = document.querySelector("#category");
const valueInput = document.querySelector("#value");
const fromSelect = document.querySelector("#from");
const toSelect = document.querySelector("#to");
const swapButton = document.querySelector("#swap");
const errorMessage = document.querySelector("#error");
const resultOutput = document.querySelector("#result");

// Replaces the options of a <select> with one option per entry.
function fillSelect(select, entries) {
  const options = Object.entries(entries).map(
    ([key, { label }]) => new Option(label, key)
  );
  select.replaceChildren(...options);
}

function loadUnits() {
  const { units } = CATEGORIES[categorySelect.value];
  fillSelect(fromSelect, units);
  fillSelect(toSelect, units);
  toSelect.selectedIndex = 1; // Start with two different units.
}

function showResult(text, error = "") {
  resultOutput.textContent = text;
  errorMessage.textContent = error;
  valueInput.setAttribute("aria-invalid", String(error !== ""));
}

function update() {
  const { units } = CATEGORIES[categorySelect.value];
  const fromUnit = units[fromSelect.value];
  const toUnit = units[toSelect.value];

  try {
    const value = parseValue(valueInput.value);
    const result = convert(value, fromUnit, toUnit);
    showResult(
      `${formatNumber(value)} ${fromUnit.symbol} = ${formatNumber(result)} ${toUnit.symbol}`
    );
  } catch (error) {
    showResult("", error.message);
  }
}

function swapUnits() {
  [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
  update();
}

fillSelect(categorySelect, CATEGORIES);
loadUnits();

categorySelect.addEventListener("change", () => {
  loadUnits();
  update();
});
valueInput.addEventListener("input", update);
fromSelect.addEventListener("change", update);
toSelect.addEventListener("change", update);
swapButton.addEventListener("click", swapUnits);
// Pressing Enter must not reload the page.
form.addEventListener("submit", (event) => event.preventDefault());