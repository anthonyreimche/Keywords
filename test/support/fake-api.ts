// A stand-in Safelight API over real React and zustand. The catalogue store holds
// the project's photos; the UI store holds the Library filter with core's
// rating, flag and label fields beside the keywords, and merges setFilter
// patches the way core's does. Every setFilter patch is recorded, and so is
// every registration. Each kit control renders a plain element carrying the
// props it was given as data-kit attributes, so tests can see which kit
// control drew what.

import * as React from "react";
import { create, type StoreApi as ZustandStore, type UseBoundStore } from "zustand";
import type {
  BadgeProps,
  ButtonProps,
  LibraryFilter,
  ListProps,
  ListRowProps,
  PanelContribution,
  SafelightAPI,
  StylesheetContribution,
  TextInputProps,
  TextProps,
  UITokens,
} from "../../src/safelight";

type StoreApi<T> = UseBoundStore<ZustandStore<T>>;
type Tokens = Pick<UITokens, "textMuted">;

/** A photo with only the field the extension reads. */
export interface FakePhoto {
  keywords: string[];
}

export interface CatalogStoreState {
  photos: FakePhoto[];
}

/** Core's filter fields. The store holds them all, so tests can see setFilter
 *  leave the ones this extension never touches. */
export type FullFilter = Pick<LibraryFilter, "rating" | "ratingOp" | "flag" | "label" | "keywords">;

export interface UIStoreState {
  filter: FullFilter;
  setFilter(patch: Partial<LibraryFilter>): void;
}

export const NO_FILTER: FullFilter = { rating: 0, ratingOp: "gte", flag: "any", label: "any", keywords: [] };

export const TOKENS: Tokens = {
  textMuted: "var(--color-text-muted)",
};

function Button({ variant = "secondary", size = "md", active = false, full = false, type = "button", ...rest }: ButtonProps) {
  return React.createElement("button", {
    ...rest,
    type,
    "data-kit": "Button",
    "data-variant": variant,
    "data-size": size,
    "data-active": String(active),
    "data-full": String(full),
  });
}

function TextInput({ value, onChange, ...rest }: TextInputProps) {
  return React.createElement("input", {
    ...rest,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
    "data-kit": "TextInput",
  });
}

function Text({ tone = "primary", size = "sm", title, children }: TextProps) {
  return React.createElement("span", { "data-kit": "Text", "data-tone": tone, "data-size": size, title }, children);
}

function Badge({ children, tone, onRemove, removeLabel }: BadgeProps) {
  return React.createElement(
    "span",
    { "data-kit": "Badge", "data-tone": tone },
    React.createElement("span", { "data-part": "label" }, children),
    onRemove && React.createElement("button", { type: "button", onClick: onRemove, "aria-label": removeLabel }, "×"),
  );
}

function List({ children, ariaLabel }: ListProps) {
  return React.createElement("ol", { "data-kit": "List", "aria-label": ariaLabel }, children);
}

function ListRow({ label, detail, selected = false, type = "button", ...rest }: ListRowProps) {
  return React.createElement(
    "li",
    { "data-kit": "ListRow", "data-selected": String(selected) },
    React.createElement(
      "button",
      { ...rest, type },
      React.createElement("span", { "data-part": "label" }, label),
      React.createElement("span", { "data-part": "detail" }, detail),
    ),
  );
}

export const KIT = { tokens: TOKENS, Button, TextInput, Text, Badge, List, ListRow };

/** The members of the API the extension touches; the rest stay absent. */
interface FakeMembers {
  version: SafelightAPI["version"];
  extensionId: string;
  react: SafelightAPI["react"];
  registerPanel: SafelightAPI["registerPanel"];
  registerStylesheet: SafelightAPI["registerStylesheet"];
  ui: typeof KIT;
  stores: { useCatalogStore: StoreApi<CatalogStoreState>; useUIStore: StoreApi<UIStoreState> };
  i18n: SafelightAPI["i18n"];
}

export interface Rig {
  api: SafelightAPI;
  catalog: StoreApi<CatalogStoreState>;
  ui: StoreApi<UIStoreState>;
  /** Every setFilter patch, in order. */
  patches: Partial<LibraryFilter>[];
  panels: PanelContribution[];
  stylesheets: StylesheetContribution[];
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

/** One photo per entry, carrying those keywords. */
export function fakeApi(
  {
    photos = [],
    filter = {},
    language = "en",
    messages = {},
  }: { photos?: string[][]; filter?: Partial<FullFilter>; language?: string; messages?: Record<string, string> } = {},
): Rig {
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const patches: Partial<LibraryFilter>[] = [];
  const panels: PanelContribution[] = [];
  const stylesheets: StylesheetContribution[] = [];
  const catalog = create<CatalogStoreState>()(() => ({
    photos: photos.map((keywords) => ({ keywords })),
  }));
  const ui = create<UIStoreState>()((set) => ({
    filter: { ...NO_FILTER, ...filter },
    setFilter: (patch) => {
      patches.push(patch);
      set((s) => ({ filter: { ...s.filter, ...patch } }));
    },
  }));
  const members: FakeMembers = {
    version: 1,
    extensionId: "safelight.keywords",
    react: React,
    registerPanel: (c) => void panels.push(c),
    registerStylesheet: (c) => void stylesheets.push(c),
    ui: KIT,
    stores: { useCatalogStore: catalog, useUIStore: ui },
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
  };
  return { api: members as unknown as SafelightAPI, catalog, ui, patches, panels, stylesheets, asked };
}
