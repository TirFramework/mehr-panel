# Mehr Panel — AI Override Guide

> **Audience:** AI coding agents and developers customizing the React admin panel **without forking core files**.
>
> **Where this file lives (ships with the panel into the app):**
> - In the package: `src/react/src/docs/AI_OVERRIDE_GUIDE.md`
> - After `php artisan vendor:publish --tag=mehr-panel`: `resources/admin/src/docs/AI_OVERRIDE_GUIDE.md`
>
> **Base path for code paths below:** relative to the React `src/` folder  
> (`src/react/src/` in the package, or `resources/admin/src/` in the Laravel app).
>
> **Rule of thumb:** copy a `*.sample` → remove `.sample` → export `default`. Vite ignores `.sample` files.

### AI quick index (read sections on demand)

Do **not** load this whole file into context unless the task spans multiple areas. Jump to one section:

| Task | Section |
|------|---------|
| What not to edit / where to customize | **§0** Core vs custom |
| Pick override mechanism | **§1** Decision tree |
| Module screens, routes, flat-file gotcha | **§2** Dynamic pages |
| Toolbar / IndexBody / login slots | **§3** Dynamic slots |
| `useIndexPage`, `IndexShell`, list vs table | **§4** Index composition API |
| New field type, schema keys, `type` list, `options`, `data` vs `record` | **§5** Custom field components (+ subsections *Field object*, *Built-in type values*) |
| Login / forgot password | **§6** Auth overrides |
| Top header | **§7** Top header layout |
| Ant Design tokens | **§8** Theme override |
| Global CSS | **§9** CSS override |
| Translation merge | **§10** Locales |
| Resolvers | **§11** Shared resolvers |
| Pre-ship checklist | **§12** Checklist for AI agents |
| Copy-paste samples list | **§13** Quick reference — all sample files |
| Short recipes | **§14** Minimal recipes |
| Form column width `col` | **`docs/FIELD_COL.md`** (separate file) |

---

## 0. Core vs custom — what you may NEVER edit

The panel ships a full React app. **Everything that comes from the package is core.** On upgrade / re-publish, core is replaced. **Do not modify core files for project-specific behavior.** Use file-drop overrides only.

### Forbidden (panel core — never change for customization)

Treat these as **read-only** when implementing features for a product / tenant / client:

| Area | Paths (under `…/src/`) |
|------|-------------------------|
| App entry & routing | `main.jsx`, `MyApp.jsx` |
| Built-in pages | `pages/**` (`Index`, `List`, `Detail`, `Create`, `Custom`, `Login` wiring, …) |
| Layouts | `layouts/**` (`DefaultLayout`, `Login`, `AuthShell`, …) |
| Blocks / UI chrome | `blocks/**` (`IndexShell`, `IndexTableBody`, `Sidebar`, `Form`, `Filter*`, …) |
| Hooks | `hooks/**` (`useIndexPage`, `useLogin`, `useTableColumns`, …) |
| Built-in field components | `components/Field.jsx`, `Text.jsx`, `Select.jsx`, `Submit.jsx`, and every other **existing** built-in type |
| Lib / resolvers | `lib/**` (`utils`, `resolveDynamicPage`, `resolveOverride`, helpers, …) |
| Context / config / API | `context/**`, `constants/**`, `Request/**` (and similar) |
| Default theme merge | `theme/default.js`, `theme/mergeTheme.js` |
| Base styles | `assets/index.css` (and other shipped CSS except `custom.css`) |
| Shipped locale dictionaries | `locales/en/panel.js`, `locales/fa/panel.js`, `locales/de/panel.js` (and other package locale files) |
| Samples (templates only) | any `*.sample` — **copy**, don’t “fix” the sample in place for production |
| Package PHP / publish stubs | outside React: ServiceProvider, routes, views, `src/dashboard.jsx` publish stub, etc. (unless you are developing the **package** itself) |

**Also forbidden:** editing a file under `dynamic-*` that is still named `*.sample`, or renaming core files, or patching `node_modules`.

If the task seems to require editing a forbidden path, **stop** and use an allowlisted override instead (or ask the user if they are intentionally developing the panel package core).

### Allowed (project customization only)

Create or edit **only** these:

| Purpose | Path |
|---------|------|
| Module screens | `dynamic-pages/**/*.jsx` (real files, not `.sample`) |
| Injection slots | `dynamic-slots/**/*.jsx` |
| Top header | `dynamic-layouts/**/CustomTopHeader.jsx` |
| Login / forgot page | `dynamic-public-routes/**/*.jsx` |
| Theme tokens | `theme/override.js` |
| Extra CSS | `assets/custom.css` |
| **New** field type (new backend `type` name) | `components/{NewType}.jsx` — **add only**; never replace built-in `Text`/`Select`/… |
| Extra translation keys | new files under `locales/{en\|fa\|de}/*.js` (merge); don’t rewrite shipped `panel.js` |
| Docs / Cursor rules for the team | `docs/AI_OVERRIDE_GUIDE.md` (this file — ships with publish); optional project `.cursor/rules` from publish tag |

**Compose, don’t fork:** override pages should `import` core hooks/blocks (`useIndexPage`, `IndexShell`, …) and leave those core files untouched.

### Working in the `mehr-panel` package repo

- **Product customization** → same rules: only allowlisted paths (or samples as templates).
- **Developing the panel itself** (bugfix / new core feature) → core edits are allowed **only when the user explicitly asks to change the package core**.

---

## 1. Decision tree (what should I override?)

| Goal | Mechanism | Where |
|------|-----------|--------|
| Custom UI for one module view (index/list/detail/form) | Dynamic page | `dynamic-pages/…` |
| Keep Index toolbar; only change table → cards/custom rows | Slot `IndexBody` | `dynamic-slots/IndexBody.jsx` |
| Inject UI into toolbar / form / layout / login / sidebar | Named slot | `dynamic-slots/{Name}.jsx` |
| New form field type from backend schema | Custom field component | `components/{Type}.jsx` |
| Replace login / forgot-password page | Public route override | `dynamic-public-routes/…` |
| Replace top header | Layout override | `dynamic-layouts/CustomTopHeader.jsx` |
| Ant Design tokens / component theme | Theme override | `theme/override.js` |
| Global CSS tweaks | CSS override | `assets/custom.css` |
| Auth logic only (token, API) | Import hook, don’t drop file | `hooks/useLogin.js`, `useForgotPassword.js` |

**Prefer compose over replace:** reuse `useIndexPage` + `IndexShell` + body blocks instead of rewriting data fetching.

**After adding a new glob-matched file:** restart Vite so `import.meta.glob` picks it up.

---

## 2. Dynamic pages (module screens)

### Routes (`MyApp.jsx` → `pages/Custom.jsx`)

| URL | `type` prop | Default page | View filename |
|-----|-------------|--------------|---------------|
| `/:panel/:module` | `"index"` | `pages/Index.jsx` (env → table or list) | `index.jsx` |
| `/:panel/:module/table` | `"table"` | `pages/Table.jsx` | `table.jsx` |
| `/:panel/:module/list` | `"list"` | `pages/List.jsx` (cards) | `list.jsx` |
| `/:panel/:module/detail` | `"detail"` | `pages/Detail.jsx` | `detail.jsx` |
| `/:panel/:module/create-edit` | `"create"` | `pages/Create.jsx` | `create-edit.jsx` |

**Index default view (`MEHR_PANEL_INDEX_VIEW`):** `table` (default if empty) or `list`.  
The index URL renders that view; `/table` and `/list` always stay available as dedicated routes.  
If there is no `index.jsx` override, Custom falls through to the env view’s override (`table.jsx` / `list.jsx`).

Resolver: `lib/resolveDynamicPage.js`.

### Priority (highest first)

For panel=`admin`, module=`client`, type=`list`:

1. `dynamic-pages/admin/client/list.jsx`
2. `dynamic-pages/admin/client.jsx` *(flat — all views without a folder override)*
3. `dynamic-pages/client/list.jsx`
4. `dynamic-pages/client.jsx` *(flat — all views)*
5. Built-in (`Index` / `Table` / `List` / `Detail` / `Create`)

### Export contract

```jsx
export default function MyPage({ type, ...props }) {
  // type: "index" | "table" | "list" | "detail" | "create"
  return …;
}
```

### Folder styles

```
dynamic-pages/
  client.jsx                          # flat — MUST branch on type
  client/
    index.jsx
    table.jsx
    list.jsx
    detail.jsx
    create-edit.jsx
  admin/
    client.jsx
    client/
      index.jsx
    dashboard.jsx
```

### Samples to copy

| Sample | Becomes |
|--------|---------|
| `dynamic-pages/client.jsx.sample` | `client.jsx` |
| `dynamic-pages/client/index.jsx.sample` | `client/index.jsx` |
| `dynamic-pages/client/table.jsx.sample` | `client/table.jsx` |
| `dynamic-pages/client/list.jsx.sample` | `client/list.jsx` |
| `dynamic-pages/client/detail.jsx.sample` | `client/detail.jsx` |
| `dynamic-pages/client/create-edit.jsx.sample` | `client/create-edit.jsx` |
| `dynamic-pages/admin/client/index.jsx.sample` | `admin/client/index.jsx` |
| `dynamic-pages/dashboard.jsx.sample` | `dashboard.jsx` |
| `dynamic-pages/admin/dashboard.jsx.sample` | `admin/dashboard.jsx` |

### Recommended table override

```jsx
import useIndexPage from "../../hooks/useIndexPage";
import IndexShell from "../../blocks/IndexShell";
import IndexTableBody from "../../blocks/IndexTableBody";
import NotFoundPage from "../../pages/NotFoundPage";

export default function ClientTable() {
  const index = useIndexPage();
  if (index.notFound) return <NotFoundPage />;
  return (
    <IndexShell index={index} className="custom-client-table">
      <IndexTableBody index={index} />
    </IndexShell>
  );
}
```

### Recommended list override

Same as built-in `pages/List.jsx`: `useIndexPage` + `useIndexCardsFilters` + `useIndexCardsSort` + `IndexShell` (`afterSearch`, `belowToolbar`, `hideCustomCol`) + `IndexCardsBody`.

### CRITICAL gotcha — flat file hijacks `/list` and `/table`

A flat `dynamic-pages/client.jsx` matches **every** view that has no folder file. If you forget `type === "list"` / `"table"`, those URLs may show the wrong screen.

```jsx
// ✅ ALWAYS branch all types in flat overrides
function Client({ type, ...props }) {
  if (type === "detail") return <Detail {...props} />;
  if (type === "create") return <Create {...props} />;
  if (type === "list") return <List {...props} />;
  if (type === "table") return <Table {...props} />;
  return <Index {...props} />;
}
```

**Prefer folder files** (`client/index.jsx`, `client/table.jsx`, `client/list.jsx`, …) when views differ.

---

## 3. Dynamic slots (injection points)

Resolver: `components/Slot.jsx` + `lib/resolveOverride.js`.

### Priority

1. `dynamic-slots/{panel}/{Name}.jsx`
2. `dynamic-slots/{Name}.jsx`
3. `fallback` (often `null`)

### Built-in slot names

| Name | Mounted in | Props |
|------|------------|-------|
| `LoginHeader` | `layouts/AuthShell.jsx` | — |
| `LoginExtra` | `layouts/AuthShell.jsx` | — |
| `IndexToolbar` | `blocks/IndexShell.jsx` | `pageModule` |
| `FormBeforeFields` | `blocks/Form.jsx` | `pageModule`, `pageType`, `form` |
| `LayoutBeforeContent` | `layouts/DefaultLayout.jsx` | — |
| `SidebarFooter` | `blocks/Sidebar.jsx` | — |
| **`IndexBody`** | `blocks/IndexBody.jsx` *(not `<Slot>`)* | `{ index }` from `useIndexPage()` |

Any other `{Name}.jsx` works if you add `<Slot name="YourName" … />` in core or an override.

### Export

```jsx
export default function IndexToolbar({ pageModule }) {
  return <button type="button">Extra for {pageModule}</button>;
}
```

### IndexBody — change rows UI, keep search/filters/AI/create

Drop `dynamic-slots/IndexBody.jsx` (see `IndexBody.jsx.sample`).

Default when missing: `IndexTableBody`.

```jsx
import IndexCardsBody from "../blocks/IndexCardsBody";

export default function IndexBody({ index }) {
  return <IndexCardsBody index={index} />;
}
```

**Note:** `/list` already uses cards via `pages/List.jsx`. Prefer `MEHR_PANEL_INDEX_VIEW=list` (or the `/list` route) over replacing IndexBody on the index URL unless you need a custom grid on table mode.

### Samples

- `dynamic-slots/IndexBody.jsx.sample`
- `dynamic-slots/IndexToolbar.jsx.sample`
- `dynamic-slots/LoginHeader.jsx.sample`

---

## 4. Index composition API

```
useIndexPage()  →  object "index"
IndexShell      →  title, search, AI, CustomCol, filter tags, Create, IndexToolbar slot
  children      →  IndexBody | IndexTableBody | IndexCardsBody | your UI
```

| Piece | Path |
|-------|------|
| Hook | `hooks/useIndexPage.js` |
| Shell | `blocks/IndexShell.jsx` |
| Body resolver | `blocks/IndexBody.jsx` |
| Table | `blocks/IndexTableBody.jsx` |
| Cards | `blocks/IndexCardsBody.jsx` |
| Card filter draft UI | `blocks/IndexCardsFilters.jsx` → `useIndexCardsFilters(index)` |
| Pagination label | `blocks/IndexPaginationTotal.jsx` |

### Useful `index` fields

`form`, `t`, `pageModule`, `pageData`, `indexData`, `columns`, `mergedColumns`, `rows`, `pagination`, `setPagination`, `listPagination`, `isEmpty`, `emptyDescription`, `notFound`, `loadErrorStatus` (404 \| 403 \| 500), `headerLoading`, `bodyLoading`, `handleChangeTable`, `onSearch`, `handleClearFilters`, `handleAiFilters`, `handleAiClear`, `handleAiModeChange`, `handleColumnChange`, `handlePaginationChange`, `removeFilterKey`, queries, …

### `IndexShell` extra props (list-style)

- `afterSearch` — node next to Search (e.g. Apply filters button)
- `belowToolbar` — filter panel under toolbar
- `hideCustomCol` — hide column picker (cards don’t need it)
- `className`

---

## 5. Custom field components

Dispatcher: `components/Field.jsx`.

### How types resolve

1. If `type` is in the **built-in map** → that component (Text, Select, DatePicker, …).
2. Else lazy-load `components/{type}.jsx` via Vite glob.
3. Missing file → error UI `"Error loading the field: {type}"`.

**Filename must equal backend `type` (case-sensitive).**  
Example: schema `{ "type": "RatingStars" }` → `components/RatingStars.jsx`.

### Built-ins cannot be replaced by dropping a same-named file

`Text`, `Select`, `Number`, … are wired in the map. A custom `Text.jsx` is **ignored**. Use a **new type name** (e.g. `MyText`) on the backend.

### Creating a field

```jsx
// components/RatingStars.jsx
import { Form, Rate } from "antd";
import { separationRules } from "../lib/helpers";
import Readonly from "../blocks/Readonly";

export default function RatingStars(props) {
  const rules = separationRules({
    pageType: props.pageType,
    rules: props.rules,
    creationRules: props.creationRules,
    updateRules: props.updateRules,
  });

  if (props.readonly) {
    return (
      <Readonly>
        {!props.hideLabel && <div>{props.display}</div>}
        <Rate disabled value={Number(props.value) || 0} />
      </Readonly>
    );
  }

  return (
    <Form.Item
      name={props.name}
      label={props.hideLabel ? undefined : props.display}
      rules={rules}
      initialValue={props.value}
    >
      <Rate disabled={props.disable} />
    </Form.Item>
  );
}
```

`FormGroup` wraps each field in a responsive `Col` and spreads all schema props into `Field`.

### Typical props

`name`, `type`, `display`, `value`, `rules`, `creationRules`, `updateRules`, `pageType`, `readonly`, `disable`, `options`, `data`, `dataSet`, `col`, `existent`, `form`, `relation`, `table`, `hideLabel`, `testId`, …

**Label hide** — two places only:

| Place | Effect |
|--------|--------|
| top-level `hideLabel` | Forced hide (e.g. table cells) |
| `options.hideLabel` | Hide the field label from schema |

**Other label options** on `options`:

| Option | Effect |
|--------|--------|
| `options.inlineLabel` | Label and control on one row; colon after the label |
| `options.from` (Slug) | Sync slug from that form field. Starts locked; pencil unlocks for manual edit; lock re-syncs from source |

Example:

```json
{ "type": "Text", "display": "Name", "options": { "hideLabel": true } }
```

```json
{ "type": "Text", "display": "Name", "options": { "inlineLabel": true } }
```

```json
{ "type": "Slug", "name": "slug", "display": "Slug", "options": { "from": "title" } }
```

### `data` vs `record` (CRITICAL)

| Prop | Meaning |
|------|---------|
| `data` / `dataSet` | Select/Radio/Transfer **options** from schema |
| `record` | Current **table row** (set in `lib/utils.jsx` cell renderer) |
| `id` | Row primary key for inline editing |
| `rowIndex` | Row index in table |

**Never pass the row as `data={row}`** after `{...item.field}` — it overwrites Select options and breaks the field.

`existent: false` → `Field` returns `null`.

### Backend API — where the schema comes from

The React app does **not** hard-code form layouts per module. The **Laravel / Tir CRUD backend** returns field definitions; the panel renders them via `Field.jsx`.

| Screen | HTTP (typical) | Response shape (typical) |
|--------|----------------|--------------------------|
| Create form | `GET /api/v1/{module}/create` | `{ fields: Field[], validationMsg?: object, … }` |
| Edit form | `GET /api/v1/{module}/{id}/edit` | same |
| Detail | `GET /api/v1/{module}/{id}` | fields for read-only layout |
| Index table | `GET /api/v1/{module}/data` + column meta | `{ cols: Column[], configs: … }` |

Initial values: any field with `name` + `value` is applied to the Ant Design form (`blocks/Form.jsx` → `traverseFields`).

Submit: `POST /api/v1/{module}` (create) or `PUT /api/v1/{module}/{id}` (update) with flat form values (nested / repeater keys may use dotted or indexed names — see `lib/helpers/onFinish.js` → `fixNumber`).

**Panel env (Laravel):** UI language list and defaults come from `MEHR_PANEL_*` in the project `.env` (injected via `config/mehr-panel.php` → `window.__MEHR_PANEL_CONFIG__`). See README — not `resources/admin/.env`.

### Field object — common schema keys

Each entry in `fields[]` is spread into `<Field {...field} />` (plus form context props).

| Key | Required | Purpose |
|-----|----------|---------|
| `type` | yes | Component key — built-in map in `Field.jsx` or `components/{type}.jsx` |
| `name` | usually | Ant Design `Form.Item` name (omit for purely decorative types like `Blank`, `Button`) |
| `display` | usual | Label / title text |
| `value` | optional | Initial value (create/edit/detail) |
| `defaultValue` | optional | Fallback initial value |
| `options` | optional | Type-specific settings (object, or JSON **string** — some components parse twice) |
| `rules` | optional | Validation — see below |
| `creationRules` | optional | Extra rules when `pageType === "create"` |
| `updateRules` | optional | Extra rules when `pageType === "edit"` |
| `data` or `dataSet` | Select/Radio/Transfer | **Option list** `{ value, label, color? }[]` — not the table row |
| `readonly` | optional | Read-only display |
| `disable` | optional | Disabled input |
| `col` | optional | Form grid width — full spec in **`docs/FIELD_COL.md`** |
| `children` | optional | Nested fields for `type: "Group"` |
| `existent` | optional | `false` → field not rendered |
| `hideLabel` | optional | Force hide label (table sets this) |
| `comment` | optional | `{ title, content }` — help tooltip on label |
| `testId` | optional | `data-cy` for tests |
| `relation` | optional | Relation metadata (Select / custom fields) |
| `timezone` | optional | DatePicker: `[enableBoolean, tzString]` |

Form context props added by the panel (do not send from backend): `pageType` (`create` \| `edit`), `form`, `table`, `record`, `rowIndex`, `id`.

### Built-in `type` values (`components/Field.jsx`)

These types are **registered in code** — you cannot override them by dropping `Text.jsx` etc.

| Category | `type` values |
|----------|----------------|
| Inputs | `Text`, `Textarea`, `Number`, `Password`, `Select`, `Radio`, `Checkbox`, `Switch`, `ColorPicker`, `Slug`, `Editor` |
| Date/time | `DatePicker`, `RangePicker` |
| Files | `FileUploader` |
| Layout | `Group`, `Blank`, `Link`, `Button` |
| Form actions | `Submit`, `Cancel`, `SaveAndClose`, `Additional` |

**Extra types shipped as separate files** (lazy-loaded when `type` matches filename): e.g. `Hidden`, `Transfer`, `Price`, `AI`, `Custom` — only if `components/{Type}.jsx` exists in the app.

**New product types:** use a **new** `type` string + new `components/MyType.jsx` (see example above).

### Validation rules

`rules`, `creationRules`, and `updateRules` are merged by `separationRules` (`lib/helpers/index.js`).

- **Laravel-style strings:** `"required"`, `"nullable"`, `"email"`, `"numeric"`, `"integer"`, `"min:3"`, `"max:255"`, `"between:1,10"`, `"size:8"`, `"alpha"`, `"alpha_num"`, `"digits:4"`, `"url"`, or pipe-combined `"required\|email"`.
- **Ant Design objects:** `{ required: true }`, `{ type: "email" }`, `{ min: 0, max: 100 }`, `{ pattern: /…/ }`, etc.
- Duplicate rule keys are merged (e.g. `min` takes the **stricter** value).

`FileUploader` also reads `mimes:jpeg,png,pdf` from rules via `getAccept()`.

### `options` — cross-cutting

| Option | Effect |
|--------|--------|
| `options.hideLabel` | Hide label (schema-driven) |
| `options.inlineLabel` | Label + control on one row |
| `options.placeholder` | Input placeholder |
| `options.comment` / top-level `comment` | Label help (see `fieldLabel.jsx`) |
| `options.addonBefore` / `addonAfter` | Prefix/suffix chip (text or `<svg…>`) — **Input addons** cookbook |

**Group** (`type: "Group"`): `children` array + `options` such as `plain`, `noCard`, `noBorder`, `borderless`, `showCard: false` (see `components/Group.jsx`).

### `options` — Select

- `data` / `dataSet`: `{ value, label, color? }[]` (sorted by label in UI).
- `options.linkTemplate`: build link URL from selected value (detail routes).
- Input addons: `addonBefore`, `addonAfter` (see `InputAddon.jsx` / `extractAddonOptions`).

### `options` — Number

- `separator` — thousands separator for display.
- `allowLeadingZeros` — digit-only fields with leading zeros.
- Passed through to `InputNumber` after extracting addon options.

### `options` — Slug

- `options.from` — source field name; slug starts locked and syncs from that field until the user unlocks (see `components/Slug.jsx`).

### `options` — DatePicker & Jalali (Shamsi)

**Use `type: "DatePicker"` only** — the panel picks Gregorian vs Jalali internally (`components/DatePicker.jsx`, `lib/jalaliGenerateConfig.js` → `resolveUseJalali`).

**When the UI uses Jalali calendar:**

| Condition | Jalali? |
|-----------|---------|
| Panel language is `fa` (Farsi) | **yes**, unless forced off |
| `options.calendar: "gregory"` or `"gregorian"` | **no** |
| `options.jalali: false` | **no** |
| `options.calendar: "jalali"` or `"shamsi"` | **yes** (even if language is `en` / `de`) |
| `options.jalali: true` | **yes** |

**Common `options` for DatePicker:**

| Option | Purpose |
|--------|---------|
| `dateFormat` | Display/submit format string (default `YYYY/MM/DD` jalali, `YYYY-MM-DD` gregorian) |
| `showTime` | Time format string, e.g. `"HH:mm:ss"` — enables time picker |
| `picker` | Ant Design picker mode: `"date"`, `"week"`, `"month"`, `"quarter"`, `"year"` |
| `placeholder` | Placeholder text |
| `disabledPast` | `true` → disable dates before today |

**Backend examples:**

```json
{
  "type": "DatePicker",
  "name": "published_at",
  "display": "تاریخ انتشار",
  "value": "2025-01-15T10:30:00.000000Z",
  "options": {
    "calendar": "jalali",
    "dateFormat": "YYYY/MM/DD",
    "showTime": "HH:mm"
  }
}
```

```json
{
  "type": "DatePicker",
  "name": "due_at",
  "display": "Due date",
  "options": {
    "calendar": "gregorian",
    "dateFormat": "YYYY-MM-DD"
  }
}
```

**Values:** ISO-like strings from the API are parsed with dayjs; jalali mode converts for display and editing. Table/detail read-only cells use the same rules via `blocks/Render.jsx` and `resolveUseJalali`.

**Timezone:** top-level `timezone: [true, "Asia/Tehran"]` on the field enables timezone-aware parsing in `CustomDatePicker`.

`RangePicker` exists as a built-in type but is a simpler wrapper — prefer two `DatePicker` fields or a custom type if you need Jalali ranges.

### Index table columns (`cols`)

From module index/data API (normalized in `lib/utils.jsx` → `getColsNormalize`).

Typical column object:

| Key | Purpose |
|-----|---------|
| `fieldName` | Row data key |
| `dataIndex` | Dot path (split to array internally) |
| `title` | Header text |
| `field` | Full field schema (`type`, `display`, `options`, …) — passed to `Field` in cells |
| `filterType` | `DatePicker`, `Select`, `Search`, `Slider`, … for filter UI |
| `filters` | Filter options (Select labels mapped to `text`) |
| `field.sortable` | Server sort |

Cell render: `<Field {...col.field} value={cellValue} hideLabel record={row} id={rowPrimaryKey} readonly={!inlineEdit} />` — **never** set `data` to the row.

Column width: `field.options.width` (fixed), `minWidth`, `maxWidth` (default cap 400).

### Input addons — icon / text / SVG before or after the control

Used by: **`Text`**, **`Textarea`**, **`Number`**, **`Password`**, **`Select`**, **`Slug`**, **`Price`**, **`AI`** (`components/InputAddon.jsx`).

Put these **inside `options`** (object or JSON string):

| Key | Effect |
|-----|--------|
| `addonBefore` | Shown in a compact button-style slot **before** the input |
| `addonAfter` | Same **after** the input |

**Rendering rules (`renderAddonContent`):**

1. **Plain string** (not SVG) → shown as text (emoji, currency symbol, URL prefix, …).
2. **String that starts with `<svg`** (after trim) → injected as HTML (`dangerouslySetInnerHTML`) — use for **inline SVG icons** from the backend.
3. Anything else → returned as-is (rare from JSON; mainly for custom React fields).

Remaining keys in `options` (except label aliases) are passed to the underlying Ant Design control as `inputOptions` (e.g. `maxLength`, `showCount`, `mode` for Select lives outside addon keys — Select uses `data` at field top level).

**Example — text label before input (phone prefix):**

```json
{
  "type": "Text",
  "name": "mobile",
  "display": "Mobile",
  "col": 12,
  "rules": ["required"],
  "options": {
    "addonBefore": "+98",
    "placeholder": "9123456789"
  }
}
```

**Example — emoji / short symbol after input:**

```json
{
  "type": "Number",
  "name": "weight_kg",
  "display": "Weight",
  "options": {
    "addonAfter": "kg",
    "separator": ","
  }
}
```

**Example — SVG icon before input (backend sends markup string):**

Escape quotes in real JSON APIs. The string must **start with `<svg`**:

```json
{
  "type": "Text",
  "name": "website",
  "display": "Website",
  "options": {
    "addonBefore": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"10\"/></svg>",
    "placeholder": "https://"
  }
}
```

**Security:** only trusted backend/admin content should send SVG HTML.

**Example — `Price` type** (currency defaults to `addonBefore` when `options.currency` is set — see `components/Price.jsx`):

```json
{
  "type": "Price",
  "name": "amount",
  "display": "Amount",
  "value": 120000,
  "options": {
    "currency": "IRR"
  }
}
```

### Backend cookbook — JSON examples by `type`

Minimal patterns the backend can copy. Adjust `name`, `rules`, `col` as needed. See **`docs/FIELD_COL.md`** for `col`.

#### `Text` / `Textarea` / `Password`

```json
{
  "type": "Text",
  "name": "title",
  "display": "Title",
  "value": "",
  "col": "full",
  "rules": ["required", "max:255"],
  "options": {
    "placeholder": "Enter title",
    "addonBefore": "📝"
  }
}
```

```json
{
  "type": "Textarea",
  "name": "body",
  "display": "Description",
  "col": 24,
  "rules": ["nullable"],
  "options": { "rows": 4, "showCount": true, "maxLength": 500 }
}
```

#### `Number`

```json
{
  "type": "Number",
  "name": "sort_order",
  "display": "Order",
  "value": 0,
  "rules": ["integer", "min:0"],
  "options": {
    "addonBefore": "#",
    "separator": ",",
    "allowLeadingZeros": false
  }
}
```

#### `Select` / `Radio` / `Checkbox`

Options list is **`data`** (or `dataSet`) on the **field**, not inside `options`:

```json
{
  "type": "Select",
  "name": "status",
  "display": "Status",
  "value": "draft",
  "rules": ["required"],
  "data": [
    { "value": "draft", "label": "Draft", "color": "#94a3b8" },
    { "value": "published", "label": "Published", "color": "#22c55e" }
  ],
  "options": {
    "placeholder": "Choose…",
    "addonBefore": "▸"
  }
}
```

```json
{
  "type": "Radio",
  "name": "visibility",
  "display": "Visibility",
  "value": "public",
  "data": [
    { "value": "public", "label": "Public" },
    { "value": "private", "label": "Private" }
  ]
}
```

```json
{
  "type": "Checkbox",
  "name": "accept_terms",
  "display": "Accept terms",
  "value": false,
  "rules": ["required"]
}
```

#### `Switch`

```json
{
  "type": "Switch",
  "name": "is_active",
  "display": "Active",
  "value": true,
  "options": {}
}
```

(`valuePropName` / `checked` is handled by the component.)

#### `ColorPicker`

```json
{
  "type": "ColorPicker",
  "name": "brand_color",
  "display": "Brand color",
  "value": "#6366f1",
  "rules": ["required"]
}
```

#### `Slug`

```json
{
  "type": "Slug",
  "name": "slug",
  "display": "URL slug",
  "value": "my-post",
  "rules": ["required", "alpha_num"],
  "options": { "from": "title", "addonAfter": ".html" }
}
```

#### `DatePicker` (Gregorian)

```json
{
  "type": "DatePicker",
  "name": "starts_at",
  "display": "Start date",
  "value": "2026-03-01T00:00:00.000000Z",
  "options": {
    "calendar": "gregorian",
    "dateFormat": "YYYY-MM-DD",
    "disabledPast": true
  }
}
```

#### `DatePicker` (Jalali — explicit)

```json
{
  "type": "DatePicker",
  "name": "published_at",
  "display": "تاریخ انتشار",
  "options": {
    "calendar": "jalali",
    "dateFormat": "YYYY/MM/DD",
    "showTime": "HH:mm"
  }
}
```

With UI language `fa` and no `calendar` override, Jalali is the default — see table in §5 DatePicker.

#### `FileUploader`

```json
{
  "type": "FileUploader",
  "name": "attachments",
  "display": "Files",
  "value": [],
  "rules": ["nullable", "mimes:jpg,png,pdf"],
  "options": {
    "multiple": true,
    "avatar": false,
    "icon": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"48\" height=\"48\" viewBox=\"0 0 24 24\" fill=\"#6366f1\"><path d=\"M12 16V4m0 12l-4-4m4 4l4-4M4 20h16\"/></svg>"
  }
}
```

- `options.icon` or `options.dragIcon` — custom dragger icon (string SVG or text); default `InboxOutlined`.
- `options.avatar: true` — round avatar upload mode.
- Upload URL comes from field props (`uploadUrl`, `basePath`) when the backend sends them.

#### `Editor` (TinyMCE)

```json
{
  "type": "Editor",
  "name": "content",
  "display": "Content",
  "value": "<p>Hello</p>",
  "col": 24,
  "rules": ["required"]
}
```

Requires `MEHR_PANEL_TINYEMC` in Laravel `.env` for the editor API key.

#### `Group` (fieldset)

```json
{
  "type": "Group",
  "display": "Contact",
  "col": 24,
  "options": { "plain": true },
  "children": [
    {
      "type": "Text",
      "name": "contact_email",
      "display": "Email",
      "col": 12,
      "rules": ["email"]
    },
    {
      "type": "Text",
      "name": "contact_phone",
      "display": "Phone",
      "col": 12
    }
  ]
}
```

#### `Hidden`

```json
{
  "type": "Hidden",
  "name": "tenant_id",
  "value": 42,
  "rules": ["required"]
}
```

(Lazy-loaded type — `components/Hidden.jsx`.)

#### `Blank` / `Button` / `Link` (non-input chrome)

```json
{
  "type": "Blank",
  "display": "<p class=\"hint\">Internal note for admins.</p>",
  "col": 24
}
```

```json
{
  "type": "Button",
  "display": "Open site",
  "path": "https://example.com",
  "options": { "type": "link", "target": "_blank" }
}
```

**`Link`** (in-form navigation button): `path` is passed to `navigate()`; `options.icon` can be an **Ant Design icon name** (e.g. `"PlusOutlined"`). SVG strings are **not** supported on `Link` — use `addonBefore` on text fields for SVG.

```json
{
  "type": "Link",
  "display": "Back to list",
  "path": "/admin/posts",
  "options": { "type": "default", "icon": "ArrowLeftOutlined" }
}
```

#### `Additional` (repeatable rows)

Repeatable sub-forms — backend sends template in `children` / relation config; see `components/Additional.jsx`. Typically used with indexed field names that `fixNumber` normalizes on submit.

#### Table column snippet

```json
{
  "fieldName": "status",
  "title": "Status",
  "dataIndex": "status",
  "filterType": "Select",
  "filters": [
    { "value": "draft", "label": "Draft" },
    { "value": "published", "label": "Published" }
  ],
  "field": {
    "type": "Select",
    "display": "Status",
    "name": "status",
    "data": [
      { "value": "draft", "label": "Draft", "color": "#94a3b8" },
      { "value": "published", "label": "Published", "color": "#22c55e" }
    ]
  }
}
```

### Related docs

- **`docs/FIELD_COL.md`** — `col` grid contract (Persian + English).
- **README** (package root) — `MEHR_PANEL_*` env vars for Laravel apps.

---

## 6. Auth overrides

### Layers (compose)

| Layer | Path | Role |
|-------|------|------|
| Hook | `hooks/useLogin.js` | `login(payload)`, `loading`, `mustVerify`, `resetVerification` |
| Hook | `hooks/useForgotPassword.js` | reset request / password set |
| Chrome | `layouts/AuthShell.jsx` | card + `LoginHeader` / `LoginExtra` slots |
| Default UI | `layouts/Login.jsx`, `pages/ForgotPassword.jsx` | forms + notifications |
| Full page swap | `pages/DynamicPublicPage.jsx` | file-drop |

### Public routes

- `/:panel/login` → override name `Login`
- `/:panel/forgot-password` → `ForgotPassword`

Priority: `dynamic-public-routes/{panel}/Login.jsx` → `dynamic-public-routes/Login.jsx` → default.

### `login()` result statuses

`'success' | 'must_verify' | 'no_token' | 'error'` — handle each (see Login sample / default Login).

Hooks are **imported**, not file-dropped.

Samples: `dynamic-public-routes/Login.jsx.sample`, `admin/Login.jsx.sample`, `ForgotPassword.jsx.sample`.

---

## 7. Top header layout

- Drop: `dynamic-layouts/CustomTopHeader.jsx` or `dynamic-layouts/{panel}/CustomTopHeader.jsx`
- Fallback: `blocks/DefaultTopHeader.jsx`
- Wired from: `blocks/TopHeader.jsx`
- Sample: `dynamic-layouts/CustomTopHeader.jsx.sample` (also `.js.sample` may exist — prefer `.jsx`)

Receives the same props as `DefaultTopHeader` (general query data spread).

---

## 8. Theme override

1. Copy `theme/override.js.sample` → `theme/override.js`
2. Export Ant Design theme partial:

```js
export default {
  token: { colorPrimary: "#0ea5e9" },
  components: { Button: { borderRadius: 6 } },
};
```

3. Merged by `theme/mergeTheme.js` onto `theme/default.js` (shallow: top-level, `token`, each `components.*` key).
4. Loaded eagerly in `MyApp.jsx`. Dark/light algorithms still applied at runtime.

---

## 9. CSS override

1. Copy `assets/custom.css.sample` → `assets/custom.css`
2. Loaded via `import.meta.glob` in `main.jsx`
3. Useful scopes: `body.dark-mode`, `.panel-{prefix}` (from `DefaultLayout`)

---

## 10. Locales (soft extension)

`context/translations.js` merges `locales/{en|de|fa}/*.js` (eager). Add a new `*.js` exporting a default object of translation keys.

---

## 11. Shared resolvers

### `lib/resolveOverride.js` (slots, public routes, layouts)

Priority: `{folder}/{panel}/{name}.jsx` → `{folder}/{name}.jsx` → `null`.

`panel` defaults to `Config.prefix` (first URL segment at app load).

### `lib/resolveDynamicPage.js` (module pages)

Four-level priority (see §1). Uses `panelName` from `useParams()` in `Custom.jsx`.

### Suspense

Module pages (`dynamic-pages`) and most slots are `React.lazy` (Skeleton / empty fallback while loading).

**Public auth pages** (`dynamic-public-routes` Login / ForgotPassword) are loaded **eagerly** so a custom login paints on the first frame — no flash of the built-in default.

---

## 12. Checklist for AI agents

When asked to customize the panel:

1. **Read §0** — if the change targets a forbidden/core path, refuse and use an allowlisted override.
2. **Identify the smallest override** (slot vs page vs field vs theme).
3. **Copy from `*.sample`**, rename by removing `.sample` — never edit core; never “fix” by patching `pages/` / `blocks/` / `hooks/`.
4. **Compose** `useIndexPage` / `IndexShell` / existing bodies when possible.
5. For flat dynamic pages, **always handle `type` including `"list"` and `"table"`**.
6. New fields: **new type name** + `components/{Type}.jsx`; don’t try to replace built-in Text/Select.
7. Backend schema: see **§5 Backend field schema** — `type`, `name`, `options`, `rules`, Jalali via `DatePicker` + `options.calendar` / `jalali`.
8. Table cells: use **`record`**, not `data`, for the row.
9. **Restart Vite** after adding new override files.
10. Panel folder name must match URL (`/admin/...` → `admin/`).
11. Do not commit `node_modules` or secrets; only the new override files.
12. Prefer English code/comments consistent with the repo; UI strings via `t` / locales when available.

---

## 13. Quick reference — all sample files

```
dynamic-pages/client.jsx.sample
dynamic-pages/client/index.jsx.sample
dynamic-pages/client/table.jsx.sample
dynamic-pages/client/list.jsx.sample
dynamic-pages/client/detail.jsx.sample
dynamic-pages/client/create-edit.jsx.sample
dynamic-pages/admin/client/index.jsx.sample
dynamic-pages/dashboard.jsx.sample
dynamic-pages/admin/dashboard.jsx.sample
dynamic-slots/IndexBody.jsx.sample
dynamic-slots/IndexToolbar.jsx.sample
dynamic-slots/LoginHeader.jsx.sample
dynamic-public-routes/Login.jsx.sample
dynamic-public-routes/admin/Login.jsx.sample
dynamic-public-routes/ForgotPassword.jsx.sample
dynamic-layouts/CustomTopHeader.jsx.sample
theme/override.js.sample
assets/custom.css.sample
```

---

## 14. Minimal recipes

### A) Cards as the default index view

Set `MEHR_PANEL_INDEX_VIEW=list` in `.env` (restart Vite). Index URL shows cards; `/table` stays available for the grid.

Or for a one-off UI: `dynamic-slots/IndexBody.jsx` → render `IndexCardsBody` (only affects table body / IndexBody slot).

### B) Custom client list only for admin

`dynamic-pages/admin/client/list.jsx` → compose List pattern.

### C) Extra buttons on every index toolbar

`dynamic-slots/IndexToolbar.jsx` → receive `pageModule`.

### D) Banner above every form

`dynamic-slots/FormBeforeFields.jsx` → receive `pageModule`, `pageType`, `form`.

### E) Custom branded login for admin only

`dynamic-public-routes/admin/Login.jsx` → use `useLogin` + `AuthShell` or full custom UI.

### F) New schema field type `MapPicker`

`components/MapPicker.jsx` + backend `type: "MapPicker"`.
