# Admin Panel Style System

Har admin page pe consistently follow karo. Sab styles `app/globals.css` mein defined hain.

## CSS Variables (auto dark/light)

| Variable | Dark | Light |
|----------|------|-------|
| `--admin-separator` | #3f4149 | #eee |
| `--admin-bg` | #222327 | #fff |
| `--admin-bg-card` | #222327 | #f9f9f9 |
| `--admin-bg-input` | #1b1c20 | #fff |
| `--admin-border` | rgba(255,255,255,0.1) | #eee |
| `--admin-text` | rgba(255,255,255,0.9) | #333 |
| `--admin-text-muted` | rgba(255,255,255,0.55) | #666 |

## Classes

### Cards / Sections
- **`admin-card`** – Section container. Border uses `--admin-separator` (#3f4149 dark).
- **`admin-card p-6`** – Card with padding.
- **`admin-divider`** – Divider inside cards (border-top + padding).

### Tables
- **`admin-table-wrap`** – Table wrapper. Border, thead, tbody rows use separator color.
- **`admin-table-row-selected`** – Selected row highlight (tr pe add karo).

### Buttons
- **`admin-btn`** – Secondary (Cancel, Add, Refresh, etc.)
- **`admin-btn-primary`** – Primary blue (Save, Create)
- **`admin-btn admin-btn-danger`** – Red (Suspend, Delete)

### Inputs
- **`admin-input`** – input, select, textarea

### Links
- **`export-link`** – Blue link (#1a73e8)

### Sidebar / Nav links
- **`admin-nav-link`** – Inactive link (blue in light, blue-400 in dark)
- **`admin-nav-link-active`** – Active item (light grey bg + dark text in light mode; dark bg + white text in dark mode)
- Variables: `--admin-nav-link-text`, `--admin-nav-link-hover-bg`, `--admin-nav-link-active-bg`, `--admin-nav-link-active-text`

## Page Structure

```tsx
<div className="space-y-6">
  {/* Header card */}
  <div className="admin-card p-6">
    <div className="text-sm font-semibold">Page Title</div>
    <div className="mt-1 text-xs text-white/55">Description.</div>
  </div>

  {/* Form / content card */}
  <div className="admin-card p-6">
    <form>...</form>
  </div>

  {/* Table */}
  <div className="admin-table-wrap">
    <div className="overflow-x-auto">
      <table className="min-w-[...] w-full border-separate border-spacing-0">
        <thead><tr>...</tr></thead>
        <tbody>...</tbody>
      </table>
    </div>
  </div>
</div>
```

## Rules

1. **Cards**: `admin-card` use karo, `rounded-[28px]` / `bg-white/[0.04]` mat use karo.
2. **Tables**: `admin-table-wrap` use karo. Separator color auto apply hoga.
3. **Buttons**: `admin-btn` ya `admin-btn-primary`.
4. **Inputs**: `admin-input`.
5. **Separator**: Dark mode mein #3f4149 – globals handle karta hai.
