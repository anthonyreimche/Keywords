// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// Keywords in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel reads it through api.i18n, and what it
// registers (the panel's title) Safelight translates under the same key.
// Every locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { activate } from "../src/index";
import { KeywordsPanel } from "../src/KeywordsPanel";
import { React, initRuntime } from "../src/rt";
import { fakeApi } from "./support/fake-api";

interface Manifest {
  name: string;
  minAppVersion: string;
  languages: { available: string[] };
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const manifest: Manifest = JSON.parse(readFileSync(join(ROOT, "safelight.json"), "utf8"));
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const LIBRARY = [["beach", "sunset"], ["beach", "family"]];

afterEach(cleanup);

/** Every key Keywords shows: what it registers, and what its panel asks for
 *  empty, listing, filtered to nothing and with chips. */
function shownKeys(): Set<string> {
  const keys = new Set<string>();
  const rig = fakeApi({ photos: LIBRARY, filter: { keywords: ["beach"] } });
  activate(rig.api);
  for (const p of rig.panels) keys.add(p.title);
  keys.add(manifest.name);
  render(<KeywordsPanel />);
  fireEvent.change(screen.getByLabelText("Search keywords"), { target: { value: "zzz" } });
  cleanup();
  const empty = fakeApi();
  initRuntime(empty.api);
  render(<KeywordsPanel />);
  for (const asked of [rig.asked, empty.asked]) for (const k of asked) keys.add(k);
  return keys;
}

describe("Keywords in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the search, the list and the chips in the language in use", () => {
    const fr = locale("fr");
    const rig = fakeApi({ photos: LIBRARY, filter: { keywords: ["beach"] }, language: "fr", messages: fr });
    initRuntime(rig.api);
    render(<KeywordsPanel />);
    const search = screen.getByLabelText<HTMLInputElement>(fr["Search keywords"]);
    expect(search.placeholder).toBe(fr["Search keywords…"]);
    expect(screen.getByLabelText(fr["Remove {keyword} from keyword filter"].replace("{keyword}", "beach"))).toBeTruthy();
    expect(screen.getByText(fr["Clear keyword filter"])).toBeTruthy();
    expect(screen.queryByText("Clear keyword filter")).toBeNull();
  });

  it("says there are no keywords yet in the language in use", () => {
    const de = locale("de");
    const rig = fakeApi({ language: "de", messages: de });
    initRuntime(rig.api);
    render(<KeywordsPanel />);
    const message = screen.getByText(de["No keywords yet."]);
    expect(message.title).toBe(de["Add keywords to photos in the Info panel"]);
  });
});
