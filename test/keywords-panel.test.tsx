// The Keywords panel in a DOM, over real zustand catalogue and UI stores: the
// empty state, keywords counted across photos and listed most used first,
// search, clicking a keyword to add it to the grid's AND filter and again to
// drop it, the chips and Clear, and the panel following store changes made
// anywhere else (imports, the Info panel, Library Filters' Clear filters).

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CLASSES, KeywordsPanel } from "../src/KeywordsPanel";
import { React, initRuntime } from "../src/rt";
import { NO_FILTER, fakeApi, type FullFilter, type Rig } from "./support/fake-api";

afterEach(cleanup);

function mount(setup: { photos?: string[][]; filter?: Partial<FullFilter> } = {}): Rig {
  const rig = fakeApi(setup);
  initRuntime(rig.api);
  render(<KeywordsPanel />);
  return rig;
}

const EMPTY = "No keywords yet.";
const NO_MATCH = "No matching keywords.";
const LIBRARY = [["beach", "sunset"], ["beach", "family"], ["Beach Hut", "beach"], ["sunset"]];

const listRows = () => [...document.querySelectorAll<HTMLLIElement>(`.${CLASSES.list} > ol[data-kit="List"] > li[data-kit="ListRow"]`)];
const part = (el: Element, name: string) => el.querySelector(`[data-part="${name}"]`)?.textContent;
const rows = () => listRows().map((li) => [part(li, "label"), part(li, "detail")]);
const row = (keyword: string) => {
  const found = listRows().find((li) => part(li, "label") === keyword);
  if (!found) throw new Error(`no keyword row "${keyword}"`);
  return found;
};
const item = (keyword: string) => row(keyword).querySelector("button") as HTMLButtonElement;
const selected = () => listRows().filter((li) => li.dataset.selected === "true").map((li) => part(li, "label"));
const chipEls = () => [...document.querySelectorAll<HTMLElement>(`.${CLASSES.chips} > [data-kit="Badge"]`)];
const chips = () => chipEls().map((c) => part(c, "label"));
const search = () => screen.getByLabelText<HTMLInputElement>("Search keywords");
const keywordsFilter = (rig: Rig) => rig.ui.getState().filter.keywords;

describe("KeywordsPanel", () => {
  it("shows the empty message in the kit's small muted text when no photo has a keyword, with where to add them as its tooltip", () => {
    mount({ photos: [[], []] });
    const message = document.querySelector<HTMLElement>(`.${CLASSES.empty} > [data-kit="Text"]`);
    expect(message?.textContent).toBe(EMPTY);
    expect(message?.title).toBe("Add keywords to photos in the Info panel");
    expect({ ...message?.dataset }).toEqual({ kit: "Text", tone: "muted", size: "sm" });
    expect(screen.queryByLabelText("Search keywords")).toBeNull();
  });

  it("shows the empty message with no photos at all", () => {
    mount();
    expect(screen.getByText(EMPTY)).toBeTruthy();
  });

  it("counts each keyword across photos and lists the most used first, ties in first-seen order", () => {
    mount({ photos: LIBRARY });
    expect(rows()).toEqual([
      ["beach", "3"],
      ["sunset", "2"],
      ["family", "1"],
      ["Beach Hut", "1"],
    ]);
  });

  it("renders the search box as the kit's TextInput with core's placeholder, and the keywords as the kit's List of ListRows", () => {
    mount({ photos: LIBRARY });
    expect(search().placeholder).toBe("Search keywords…");
    expect(search().dataset.kit).toBe("TextInput");
    expect(search().className).toBe("");
    expect(document.querySelector(`.${CLASSES.root} > .${CLASSES.list} > ol[data-kit="List"]`)?.getAttribute("aria-label")).toBe("Keywords");
    expect(listRows()).toHaveLength(4);
    expect(selected()).toEqual([]);
  });

  it("narrows the list to keywords containing the search, ignoring case and outer spaces", () => {
    mount({ photos: LIBRARY });
    fireEvent.change(search(), { target: { value: "  BEACH " } });
    expect(rows()).toEqual([
      ["beach", "3"],
      ["Beach Hut", "1"],
    ]);
    fireEvent.change(search(), { target: { value: "zzz" } });
    expect(rows()).toEqual([]);
    expect(screen.queryByText(EMPTY)).toBeNull();
    fireEvent.change(search(), { target: { value: "   " } });
    expect(rows()).toHaveLength(4);
  });

  it("says no keyword matches, in the kit's small muted text, when the search hides every keyword", () => {
    mount({ photos: LIBRARY });
    fireEvent.change(search(), { target: { value: "zzz" } });
    const message = document.querySelector<HTMLElement>(`.${CLASSES.list} > [data-kit="Text"]`);
    expect(message?.textContent).toBe(NO_MATCH);
    expect({ ...message?.dataset }).toEqual({ kit: "Text", tone: "muted", size: "sm" });
    expect(document.querySelector('ol[data-kit="List"]')).toBeNull();
    fireEvent.change(search(), { target: { value: "sun" } });
    expect(screen.queryByText(NO_MATCH)).toBeNull();
    expect(rows()).toEqual([["sunset", "2"]]);
  });

  it("gives each keyword row its full keyword as a tooltip, so a keyword cut short by the panel can still be read", () => {
    const long = "a-very-long-keyword-for-clipping-in-a-narrow-panel";
    mount({ photos: [[long], ["beach"]] });
    expect(item(long).title).toBe(long);
    expect(item("beach").title).toBe("beach");
  });

  it("adds a clicked keyword to the filter, after any already there, and leaves the other filter fields", () => {
    const rig = mount({ photos: LIBRARY, filter: { rating: 3, flag: "pick" } });
    fireEvent.click(item("sunset"));
    fireEvent.click(item("beach"));
    expect(rig.patches).toEqual([{ keywords: ["sunset"] }, { keywords: ["sunset", "beach"] }]);
    expect(rig.ui.getState().filter).toEqual({ ...NO_FILTER, rating: 3, flag: "pick", keywords: ["sunset", "beach"] });
  });

  it("marks selected keywords and drops one when it is clicked again", () => {
    const rig = mount({ photos: LIBRARY });
    fireEvent.click(item("beach"));
    expect(selected()).toEqual(["beach"]);
    fireEvent.click(item("sunset"));
    fireEvent.click(item("beach"));
    expect(keywordsFilter(rig)).toEqual(["sunset"]);
    expect(selected()).toEqual(["sunset"]);
  });

  it("shows an accent kit chip per selected keyword, in filter order, with a full-width small kit Clear button, only while some are selected", () => {
    mount({ photos: LIBRARY, filter: { keywords: ["family", "beach"] } });
    expect(chips()).toEqual(["family", "beach"]);
    expect(chipEls().every((c) => c.dataset.tone === "accent")).toBe(true);
    const clear = screen.getByText<HTMLButtonElement>("Clear keyword filter");
    expect({ ...clear.dataset }).toEqual({ kit: "Button", variant: "secondary", size: "sm", active: "false", full: "true" });
    expect(clear.className).toBe("");
    cleanup();
    mount({ photos: LIBRARY });
    expect(document.querySelector(`.${CLASSES.selection}`)).toBeNull();
    expect(screen.queryByText("Clear keyword filter")).toBeNull();
  });

  it("drops a keyword from its chip's × button", () => {
    const rig = mount({ photos: LIBRARY, filter: { keywords: ["family", "beach"] } });
    const remove = screen.getByLabelText<HTMLButtonElement>("Remove family from keyword filter");
    expect(remove.closest('[data-kit="Badge"]')).toBe(chipEls()[0]);
    fireEvent.click(remove);
    expect(keywordsFilter(rig)).toEqual(["beach"]);
    expect(chips()).toEqual(["beach"]);
  });

  it("keeps a chip for a selected keyword the search hides", () => {
    mount({ photos: LIBRARY, filter: { keywords: ["family"] } });
    fireEvent.change(search(), { target: { value: "sun" } });
    expect(rows()).toEqual([["sunset", "2"]]);
    expect(chips()).toEqual(["family"]);
  });

  it("clears every keyword, and only the keywords, from Clear keyword filter", () => {
    const rig = mount({ photos: LIBRARY, filter: { label: "red", keywords: ["family", "beach"] } });
    fireEvent.click(screen.getByText("Clear keyword filter"));
    expect(rig.patches).toEqual([{ keywords: [] }]);
    expect(rig.ui.getState().filter).toEqual({ ...NO_FILTER, label: "red" });
    expect(chips()).toEqual([]);
    expect(selected()).toEqual([]);
  });

  it("follows photos and keywords changing in the catalogue", () => {
    const rig = mount();
    act(() => rig.catalog.setState({ photos: [{ keywords: ["dog"] }, { keywords: ["dog", "park"] }] }));
    expect(rows()).toEqual([
      ["dog", "2"],
      ["park", "1"],
    ]);
    act(() => rig.catalog.setState({ photos: [] }));
    expect(screen.getByText(EMPTY)).toBeTruthy();
  });

  it("follows the filter being reset elsewhere", () => {
    const rig = mount({ photos: LIBRARY, filter: { keywords: ["beach"] } });
    act(() => rig.ui.setState({ filter: NO_FILTER }));
    expect(chips()).toEqual([]);
    expect(selected()).toEqual([]);
  });
});
