// What activate() registers: the Keywords panel under core's old panel id,
// title and dock spot (so saved layouts keep it), and the stylesheet that
// lays it out.

import { describe, expect, it } from "vitest";
import { CLASSES, KeywordsPanel } from "../src/KeywordsPanel";
import { PANEL_ID, STYLESHEET_ID, activate } from "../src/index";
import { fakeApi } from "./support/fake-api";

describe("activate", () => {
  it("registers exactly the Keywords panel, as core's core.keywords did", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.panels).toHaveLength(1);
    expect(rig.panels[0]).toStrictEqual({
      id: "core.keywords",
      title: "Keywords",
      component: KeywordsPanel,
      defaultDock: { module: "library", direction: "left", order: 2, width: 240 },
    });
    expect(PANEL_ID).toBe("core.keywords");
  });

  it("registers one stylesheet for the panel's own layout classes, leaving the field, rows, chips, text and Clear button to core's kit", () => {
    const rig = fakeApi();
    activate(rig.api);
    expect(rig.stylesheets.map((s) => s.id)).toEqual([STYLESHEET_ID]);
    const css = rig.stylesheets[0].css;
    for (const cls of Object.values(CLASSES)) expect(css).toContain(`.${cls}`);
    expect(css).toContain(`:where(.${CLASSES.list}) { max-height: 16rem; overflow-y: auto; }`);
    expect(css).not.toMatch(/input|button|-search|-clear|-item|-chip\b|color-mix/);
  });

  it("sets no type size or colour of its own, so core's Larger text and theme reach every word", () => {
    const rig = fakeApi();
    activate(rig.api);
    const css = rig.stylesheets[0].css;
    expect(css).not.toMatch(/font-size|line-height|sl-larger-text|color|background/);
  });

  it("keeps every rule at zero specificity, below any stylesheet that restyles buttons", () => {
    const rig = fakeApi();
    activate(rig.api);
    const rules = rig.stylesheets[0].css.split("\n").filter((line) => line.includes("{"));
    const plain = rules.filter((line) => !line.includes(":where("));
    expect(plain).toEqual([]);
  });
});
