# jquery.popover.js

A lightweight, smart-positioning tooltip / popover jQuery plugin with viewport collision detection, smooth animations, and full HTML content support.

**No dependencies beyond jQuery. No build step. Drop in two files and go.**

---

## Features

- **Smart placement** — prefers `bottom`, automatically flips to `top`, `right`, or `left` when there isn't enough room
- **Viewport collision detection** — never overflows the screen on any side
- **Directional arrow** — CSS triangle that always points back at the trigger, recalculated on every open/reposition
- **Full HTML content** — headings, links, lists, buttons, images — anything goes inside the popover box
- **Smooth animations** — CSS `opacity` + `transform` transitions on both open and close
- **Responsive** — `max-width` clamps to viewport width; repositions on scroll and resize
- **One open at a time** — opening a second popover automatically closes the first
- **Keyboard accessible** — `Escape` closes the active popover
- **Callbacks** — `onOpen` / `onClose` hooks for application integration
- **Programmatic API** — open, close, and reposition from your own code
- **Themeable** — all visual values are CSS custom properties

---

## Files

| File | Purpose | Ship to production? |
|---|---|---|
| `jquery.popover.js` | Plugin logic — include after jQuery | ✅ Yes |
| `popover.css` | Plugin styles only — positioning, arrows, transitions | ✅ Yes |
| `demo.css` | Page chrome, typography, and content styles for the demo | ❌ No |
| `demo.html` | Full working demo of all features and API patterns | ❌ No |

---

## Quick Start

### 1. Include the files

```html
<head>
  <!-- Plugin CSS only — no demo styles needed -->
  <link rel="stylesheet" href="popover.css" />
</head>
<body>
  <!-- your content -->
  <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
  <script src="jquery.popover.js"></script>
</body>
```

### 2. Add markup

```html
<!-- Trigger: any element with data-popover pointing to the box -->
<button data-popover="#my-tip">Open popover</button>

<!-- Box: any element with class popover-box -->
<div id="my-tip" class="popover-box" role="tooltip">
  <h3>Hello!</h3>
  <p>I support <a href="#">full HTML</a> content.</p>
</div>
```

### 3. Initialise

```js
$(function () {
  $.popover.init();
});
```

That's it.

---

## Usage

### Auto-init (recommended)

Scans the page for every `[data-popover]` element and wires it up in one call. Accepts the same options object as `$.fn.popover`.

```js
// Init everything on the page
$.popover.init();

// Init with options
$.popover.init({ placement: 'top', gap: 16 });

// Scope to a specific container
$.popover.init({}, document.getElementById('my-section'));
```

---

### `$.fn.popover(options)` — collection plugin

Attach the plugin to a specific set of triggers. Useful when different groups of triggers need different options.

```js
// Basic
$('[data-popover]').popover();

// With options
$('#settings-trigger').popover({
  placement : 'right',
  gap       : 16,
  onOpen    : function ($box, $trig) {
    console.log('opened', $trig.attr('id'));
  },
  onClose   : function ($box, $trig) {
    console.log('closed');
  }
});
```

> **Note:** Each trigger only binds once. Calling `.popover()` multiple times on the same element is safe — double-binding is prevented internally.

---

### `$.popover` — global namespace

```js
// Auto-init all [data-popover] triggers
$.popover.init(options, context);

// Open a specific trigger programmatically
$.popover.open($('#my-trigger'));

// Open with one-off options
$.popover.open($('#my-trigger'), { placement: 'top' });

// Close whatever is currently open
$.popover.close();

// Reposition the active popover (call after dynamic content changes)
$.popover.reposition();
```

---

## Options

| Option | Type | Default | Description |
|---|---|---|---|
| `placement` | `string` | `'auto'` | Preferred placement: `'top'`, `'bottom'`, `'left'`, `'right'`, or `'auto'`. Falls back to the next available direction if there isn't enough room. |
| `gap` | `number` | `12` | Pixel gap between the trigger's edge and the popover box. |
| `edgePad` | `number` | `10` | Minimum pixel distance to keep the popover from the viewport edges. |
| `arrowSize` | `number` | `9` | Must match the CSS `--popover-arrow-size` custom property. Change both together if you want a larger/smaller arrow. |
| `activeClass` | `string` | `'is-active'` | Class added to the trigger element while its popover is open. |
| `visibleClass` | `string` | `'is-visible'` | Class added to the popover box while it is visible. |
| `onOpen` | `function` | `null` | Callback fired after the popover opens. Receives `($box, $trigger)`. |
| `onClose` | `function` | `null` | Callback fired when the popover begins closing. Receives `($box, $trigger)`. |

---

## Placement Logic

When `placement` is `'auto'` (the default), the plugin evaluates available space in all four directions and picks the first one with enough room, in this order:

```
bottom → top → right → left
```

When a specific placement is set (e.g. `'top'`), that direction is tried first. If there isn't enough room, the fallback order is:

| Preferred | Fallback order |
|---|---|
| `bottom` | bottom → top → right → left |
| `top` | top → bottom → right → left |
| `right` | right → left → bottom → top |
| `left` | left → right → bottom → top |

If no direction has sufficient space (very small screens), the preferred direction is used as a last resort.

---

## Markup Conventions

### Trigger element

Any HTML element — `<button>`, `<a>`, `<span>`, `<div>` — with a `data-popover` attribute pointing to the box by CSS selector.

```html
<button data-popover="#tip-1">Hover me</button>
<a href="#" data-popover="#tip-2">Or me</a>
<span data-popover="#tip-3">Or even me</span>
```

### Popover box

Any element with class `popover-box`. The plugin reparents it into a fixed container appended to `<body>` on first open, so it is never clipped by `overflow: hidden` ancestors.

```html
<div id="tip-1" class="popover-box" role="tooltip">
  <!-- Any HTML here -->
  <h3>Title</h3>
  <p>Description with a <a href="#">link</a>.</p>
  <ul>
    <li>Item one</li>
    <li>Item two</li>
  </ul>
  <button>Action</button>
</div>
```

### Close button inside the box

Add `data-popover-close` to any element inside a popover box to make it close the popover on click. No JavaScript needed.

```html
<div id="confirm-box" class="popover-box">
  <p>Are you sure?</p>
  <button>Confirm</button>
  <button data-popover-close>Cancel</button>
</div>
```

---

## Theming

All visual values in `popover.css` are CSS custom properties. Override them in `:root` for a global theme, or on a parent selector for a scoped one.

```css
/* Global override */
:root {
  --popover-bg         : #ffffff;
  --popover-border     : #e2e8f0;
  --popover-shadow     : 0 4px 24px rgba(0, 0, 0, 0.1);
  --popover-radius     : 8px;
  --popover-padding    : 12px 16px;
  --popover-max-width  : 300px;
  --popover-arrow-size : 9px;   /* keep in sync with JS arrowSize option */
  --popover-z          : 9999;
  --popover-duration   : 0.15s;
}

/* Scoped override — only popovers inside .dark-panel use this */
.dark-panel {
  --popover-bg     : #1a1a2e;
  --popover-border : #2d2d4e;
}
```

> **Important:** If you change `--popover-arrow-size`, also pass the matching pixel value as the `arrowSize` option to the plugin so the JS positioning calculations stay accurate.

```js
$.popover.init({ arrowSize: 12 });
```

---

## CSS Classes Reference

The plugin adds and removes these classes automatically. You can hook into them for custom styling.

| Class | Applied to | When |
|---|---|---|
| `is-active` | Trigger element | While its popover is open |
| `is-visible` | Popover box | While visible (drives the CSS transition) |
| `pos-bottom` | Popover box | Box is below the trigger (arrow points up) |
| `pos-top` | Popover box | Box is above the trigger (arrow points down) |
| `pos-right` | Popover box | Box is right of the trigger (arrow points left) |
| `pos-left` | Popover box | Box is left of the trigger (arrow points right) |

---

## Events

The plugin uses namespaced jQuery events internally (`click.popover`, `scroll.popover`, `resize.popover`, `keydown.popover`) so they never conflict with your own handlers and can be cleanly removed if needed.

---

## Browser Support

Works in any browser that supports:

- CSS custom properties (all modern browsers; IE 11 is not supported)
- `requestAnimationFrame` (all modern browsers)
- jQuery 1.9+

---

## Requirements

- jQuery **1.9** or higher
- No other dependencies

---

## License

MIT — free to use, modify, and distribute.
