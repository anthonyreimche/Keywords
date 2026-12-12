// Safelight — founded and principally authored by Anthony Reimche.
// Copyright (C) 2026 Anthony Reimche. Licensed under the GNU GPL v3 with an
// attribution-preservation term (GPL v3 §7b) — see LICENSE. This notice must
// be preserved in derived versions.

// The Library "Keywords" panel: every keyword in the project with its photo
// count; clicking one adds it to the grid's keyword filter.

import { React, api } from "./rt";

const P = "safelight-keywords";

export const CLASSES = {
  empty: `${P}-empty`,
  root: P,
  list: `${P}-list`,
  selection: `${P}-selection`,
  chips: `${P}-chips`,
} as const;

const C = CLASSES;

/** The panel's layout, as plain CSS (the app's Tailwind build never scans an
 *  extension). The text, rows, chips and controls come from core's kit, so
 *  they take the theme and Accessibility ▸ Larger text from core. `:where()`
 *  drops the rules to zero specificity, so any stylesheet of the user's own
 *  wins over them as it wins over core's layered utilities. */
export function keywordsCss(): string {
  return `
:where(.${C.empty}) { padding: 0.75rem; }
:where(.${C.root}) { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem; }
:where(.${C.list}) { max-height: 16rem; overflow-y: auto; }
:where(.${C.selection}) { display: flex; flex-direction: column; gap: 0.375rem; }
:where(.${C.chips}) { display: flex; flex-wrap: wrap; gap: 0.25rem; }
`;
}

export function KeywordsPanel() {
  const photos = api.stores.useCatalogStore((s) => s.photos);
  const filter = api.stores.useUIStore((s) => s.filter);
  const setFilter = api.stores.useUIStore((s) => s.setFilter);
  const [search, setSearch] = React.useState("");
  const t = api.i18n.useT();

  const keywordCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of photos) {
      for (const k of p.keywords) {
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [photos]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return keywordCounts;
    return keywordCounts.filter(([k]) => k.toLowerCase().includes(q));
  }, [keywordCounts, search]);

  const activeSet = React.useMemo(() => new Set(filter.keywords), [filter.keywords]);

  const toggleKeyword = (keyword: string) => {
    if (activeSet.has(keyword)) {
      setFilter({ keywords: filter.keywords.filter((k) => k !== keyword) });
    } else {
      setFilter({ keywords: [...filter.keywords, keyword] });
    }
  };

  if (keywordCounts.length === 0) {
    return (
      <div className={C.empty}>
        <api.ui.Text tone="muted" title={t("Add keywords to photos in the Info panel")}>
          {t("No keywords yet.")}
        </api.ui.Text>
      </div>
    );
  }

  return (
    <div className={C.root}>
      <api.ui.TextInput value={search} onChange={setSearch} placeholder={t("Search keywords…")} aria-label={t("Search keywords")} />
      <div className={C.list}>
        {filtered.length === 0 ? (
          <api.ui.Text tone="muted">{t("No matching keywords.")}</api.ui.Text>
        ) : (
          <api.ui.List ariaLabel={t("Keywords")}>
            {filtered.map(([keyword, count]) => (
              <api.ui.ListRow
                key={keyword}
                label={keyword}
                title={keyword}
                detail={count}
                selected={activeSet.has(keyword)}
                onClick={() => toggleKeyword(keyword)}
              />
            ))}
          </api.ui.List>
        )}
      </div>
      {filter.keywords.length > 0 && (
        <div className={C.selection}>
          <div className={C.chips}>
            {filter.keywords.map((k) => (
              <api.ui.Badge
                key={k}
                tone="accent"
                onRemove={() => toggleKeyword(k)}
                removeLabel={t("Remove {keyword} from keyword filter", { keyword: k })}
              >
                {k}
              </api.ui.Badge>
            ))}
          </div>
          <api.ui.Button size="sm" full onClick={() => setFilter({ keywords: [] })}>
            {t("Clear keyword filter")}
          </api.ui.Button>
        </div>
      )}
    </div>
  );
}
