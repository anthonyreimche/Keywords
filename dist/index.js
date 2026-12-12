//#region src/rt.ts
var e, t;
function n(n) {
	t = n, e = n.react;
}
//#endregion
//#region src/KeywordsPanel.tsx
var r = "safelight-keywords", i = {
	empty: `${r}-empty`,
	root: r,
	list: `${r}-list`,
	selection: `${r}-selection`,
	chips: `${r}-chips`
};
function a() {
	return `
:where(.${i.empty}) { padding: 0.75rem; }
:where(.${i.root}) { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem; }
:where(.${i.list}) { max-height: 16rem; overflow-y: auto; }
:where(.${i.selection}) { display: flex; flex-direction: column; gap: 0.375rem; }
:where(.${i.chips}) { display: flex; flex-wrap: wrap; gap: 0.25rem; }
`;
}
function o() {
	let n = t.stores.useCatalogStore((e) => e.photos), r = t.stores.useUIStore((e) => e.filter), a = t.stores.useUIStore((e) => e.setFilter), [o, s] = e.useState(""), c = t.i18n.useT(), l = e.useMemo(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of n) for (let n of t.keywords) e.set(n, (e.get(n) ?? 0) + 1);
		return [...e.entries()].sort((e, t) => t[1] - e[1]);
	}, [n]), u = e.useMemo(() => {
		let e = o.trim().toLowerCase();
		return e ? l.filter(([t]) => t.toLowerCase().includes(e)) : l;
	}, [l, o]), d = e.useMemo(() => new Set(r.keywords), [r.keywords]), f = (e) => {
		d.has(e) ? a({ keywords: r.keywords.filter((t) => t !== e) }) : a({ keywords: [...r.keywords, e] });
	};
	return l.length === 0 ? /* @__PURE__ */ e.createElement("div", { className: i.empty }, /* @__PURE__ */ e.createElement(t.ui.Text, {
		tone: "muted",
		title: c("Add keywords to photos in the Info panel")
	}, c("No keywords yet."))) : /* @__PURE__ */ e.createElement("div", { className: i.root }, /* @__PURE__ */ e.createElement(t.ui.TextInput, {
		value: o,
		onChange: s,
		placeholder: c("Search keywords…"),
		"aria-label": c("Search keywords")
	}), /* @__PURE__ */ e.createElement("div", { className: i.list }, u.length === 0 ? /* @__PURE__ */ e.createElement(t.ui.Text, { tone: "muted" }, c("No matching keywords.")) : /* @__PURE__ */ e.createElement(t.ui.List, { ariaLabel: c("Keywords") }, u.map(([n, r]) => /* @__PURE__ */ e.createElement(t.ui.ListRow, {
		key: n,
		label: n,
		title: n,
		detail: r,
		selected: d.has(n),
		onClick: () => f(n)
	})))), r.keywords.length > 0 && /* @__PURE__ */ e.createElement("div", { className: i.selection }, /* @__PURE__ */ e.createElement("div", { className: i.chips }, r.keywords.map((n) => /* @__PURE__ */ e.createElement(t.ui.Badge, {
		key: n,
		tone: "accent",
		onRemove: () => f(n),
		removeLabel: c("Remove {keyword} from keyword filter", { keyword: n })
	}, n))), /* @__PURE__ */ e.createElement(t.ui.Button, {
		size: "sm",
		full: !0,
		onClick: () => a({ keywords: [] })
	}, c("Clear keyword filter"))));
}
//#endregion
//#region src/index.tsx
var s = "core.keywords", c = "safelight.keywords.styles";
function l(e) {
	n(e), e.registerStylesheet({
		id: c,
		css: a()
	}), e.registerPanel({
		id: s,
		title: "Keywords",
		component: o,
		defaultDock: {
			module: "library",
			direction: "left",
			order: 2,
			width: 240
		}
	});
}
//#endregion
export { s as PANEL_ID, c as STYLESHEET_ID, l as activate };

//# sourceMappingURL=index.js.map