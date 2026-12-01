/* @ds-bundle: {"format":4,"namespace":"MLS","components":[{"name":"Button"},{"name":"Input"},{"name":"PasswordInput"},{"name":"Select"},{"name":"StatusBadge"},{"name":"VerticalTimeline"},{"name":"TierSelection"},{"name":"MarkerHeading"},{"name":"BrushHighlight"},{"name":"Eyebrow"},{"name":"StatTile"}]} */
/* Momentum Logistics: hand-written baseline components, ported from thekiwidev/mls-client@93d2a4d.
   Behaviour and props follow the repository; visual styling is provisional pending the redesign. */
(function () {
  "use strict";
  var React = window.React;
  var h = React.createElement;
  var useState = React.useState;
  var useRef = React.useRef;
  var useEffect = React.useEffect;
  var useId = React.useId || function () { var r = useRef("mls-" + Math.random().toString(36).slice(2, 8)); return r.current; };

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (!a) continue;
      if (typeof a === "string") out.push(a);
      else if (typeof a === "object") for (var k in a) if (a[k]) out.push(k);
    }
    return out.join(" ");
  }
  function omit(obj, keys) {
    var o = {};
    for (var k in obj) if (keys.indexOf(k) === -1) o[k] = obj[k];
    return o;
  }

  /* ---------- Icons (Feather paths, MIT) ---------- */
  var ICONS = {
    check: [["polyline", { points: "20 6 9 17 4 12" }]],
    checkCircle: [["path", { d: "M22 11.08V12a10 10 0 1 1-5.93-9.14" }], ["polyline", { points: "22 4 12 14.01 9 11.01" }]],
    circle: [["circle", { cx: 12, cy: 12, r: 10 }]],
    clock: [["circle", { cx: 12, cy: 12, r: 10 }], ["polyline", { points: "12 6 12 12 16 14" }]],
    zap: [["polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" }]],
    award: [["circle", { cx: 12, cy: 8, r: 7 }], ["polyline", { points: "8.21 13.89 7 23 12 20 17 23 15.79 13.88" }]],
    tag: [["path", { d: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" }], ["line", { x1: 7, y1: 7, x2: 7.01, y2: 7 }]],
    alert: [["path", { d: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" }], ["line", { x1: 12, y1: 9, x2: 12, y2: 13 }], ["line", { x1: 12, y1: 17, x2: 12.01, y2: 17 }]],
    truck: [["rect", { x: 1, y: 3, width: 15, height: 13 }], ["polygon", { points: "16 8 20 8 23 11 23 16 16 16 16 8" }], ["circle", { cx: 5.5, cy: 18.5, r: 2.5 }], ["circle", { cx: 18.5, cy: 18.5, r: 2.5 }]],
    eye: [["path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }], ["circle", { cx: 12, cy: 12, r: 3 }]],
    eyeOff: [["path", { d: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" }], ["line", { x1: 1, y1: 1, x2: 23, y2: 23 }]],
    chevronDown: [["polyline", { points: "6 9 12 15 18 9" }]],
    search: [["circle", { cx: 11, cy: 11, r: 8 }], ["line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 }]],
    package: [["line", { x1: 16.5, y1: 9.4, x2: 7.5, y2: 4.21 }], ["path", { d: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" }], ["polyline", { points: "3.27 6.96 12 12.01 20.73 6.96" }], ["line", { x1: 12, y1: 22.08, x2: 12, y2: 12 }]],
    creditCard: [["rect", { x: 1, y: 4, width: 22, height: 16, rx: 2, ry: 2 }], ["line", { x1: 1, y1: 10, x2: 23, y2: 10 }]],
    fileText: [["path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }], ["polyline", { points: "14 2 14 8 20 8" }], ["line", { x1: 16, y1: 13, x2: 8, y2: 13 }], ["line", { x1: 16, y1: 17, x2: 8, y2: 17 }]],
    calendar: [["rect", { x: 3, y: 4, width: 18, height: 18, rx: 2, ry: 2 }], ["line", { x1: 16, y1: 2, x2: 16, y2: 6 }], ["line", { x1: 8, y1: 2, x2: 8, y2: 6 }], ["line", { x1: 3, y1: 10, x2: 21, y2: 10 }]],
    mapPin: [["path", { d: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" }], ["circle", { cx: 12, cy: 10, r: 3 }]],
    inbox: [["polyline", { points: "22 12 16 12 14 15 10 15 8 12 2 12" }], ["path", { d: "M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" }]],
    xCircle: [["circle", { cx: 12, cy: 12, r: 10 }], ["line", { x1: 15, y1: 9, x2: 9, y2: 15 }], ["line", { x1: 9, y1: 9, x2: 15, y2: 15 }]],
    alertCircle: [["circle", { cx: 12, cy: 12, r: 10 }], ["line", { x1: 12, y1: 8, x2: 12, y2: 12 }], ["line", { x1: 12, y1: 16, x2: 12.01, y2: 16 }]],
    info: [["circle", { cx: 12, cy: 12, r: 10 }], ["line", { x1: 12, y1: 16, x2: 12, y2: 12 }], ["line", { x1: 12, y1: 8, x2: 12.01, y2: 8 }]],
    slash: [["circle", { cx: 12, cy: 12, r: 10 }], ["line", { x1: 4.93, y1: 4.93, x2: 19.07, y2: 19.07 }]],
    globe: [["circle", { cx: 12, cy: 12, r: 10 }], ["line", { x1: 2, y1: 12, x2: 22, y2: 12 }], ["path", { d: "M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" }]]
  };
  function Icon(props) {
    var parts = ICONS[props.name] || [];
    return h("svg", {
      className: cx("mls-icon", props.className), width: props.size || 16, height: props.size || 16, viewBox: "0 0 24 24",
      fill: props.fill || "none", stroke: "currentColor", strokeWidth: props.strokeWidth || 2,
      strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false"
    }, parts.map(function (p, i) { return h(p[0], Object.assign({ key: i }, p[1])); }));
  }

  /* ---------- Button (components/ui/button.tsx) ---------- */
  function Button(props) {
    var variant = props.variant || "primary";
    var size = props.size || "md";
    var rounded = props.rounded || "ios";
    var rest = omit(props, ["variant", "size", "rounded", "isLoading", "className", "children"]);
    return h("button", Object.assign({ type: "button" }, rest, {
      className: cx("mls-btn", "mls-btn--" + variant, "mls-btn--" + size, "mls-btn--r-" + rounded, props.className),
      disabled: props.isLoading || props.disabled,
      "aria-busy": props.isLoading ? "true" : undefined
    }), props.isLoading
      ? h("span", { className: "mls-btn__loading" }, h("span", { className: "mls-spinner", "aria-hidden": "true" }), h("span", null, "Please wait..."))
      : props.children);
  }

  /* ---------- Input (components/ui/input.tsx) ---------- */
  var Input = React.forwardRef(function Input(props, ref) {
    var generated = useId();
    var id = props.id || (props.label ? generated : undefined);
    var rest = omit(props, ["label", "wrapperClassName", "className", "id"]);
    var input = h("input", Object.assign({}, rest, { id: id, ref: ref, className: cx("mls-input", props.className) }));
    if (!props.label) return input;
    return h("div", { className: cx("mls-field", props.wrapperClassName) },
      h("label", { htmlFor: id, className: "mls-label" }, props.label), input);
  });

  /* ---------- PasswordInput (components/ui/password-input.tsx) ---------- */
  var PasswordInput = React.forwardRef(function PasswordInput(props, ref) {
    var s = useState(false), show = s[0], setShow = s[1];
    var generated = useId();
    var id = props.id || generated;
    var rest = omit(props, ["label", "className", "id"]);
    var field = h("div", { className: "mls-password" },
      h("input", Object.assign({}, rest, { id: id, ref: ref, type: show ? "text" : "password", className: cx("mls-input", "mls-input--trailing", props.className) })),
      h("button", {
        type: "button", className: "mls-password__toggle", onClick: function () { setShow(!show); },
        "aria-label": show ? "Hide password" : "Show password", "aria-pressed": show, "aria-controls": id
      }, h(Icon, { name: show ? "eyeOff" : "eye" })));
    if (!props.label) return field;
    return h("div", { className: "mls-field" }, h("label", { htmlFor: id, className: "mls-label" }, props.label), field);
  });

  /* ---------- Select (components/ui/select.tsx) ---------- */
  // utils/search-text.ts: accent-insensitive match, so "Lodz" finds "Łódź".
  function foldForSearch(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/ł/g, "l").replace(/Ł/g, "L").replace(/ß/g, "ss").toLowerCase().trim();
  }
  function matchesSearch(label, term) { return !term || foldForSearch(label).indexOf(foldForSearch(term)) !== -1; }

  function Select(props) {
    var options = props.options || [];
    var o = useState(false), open = o[0], setOpen = o[1];
    var t = useState(""), term = t[0], setTerm = t[1];
    var a = useState(-1), active = a[0], setActive = a[1];
    var box = useRef(null), search = useRef(null), trigger = useRef(null);
    var listId = useId(), labelId = useId();
    var selected = options.find(function (x) { return x.value === props.value; });

    function close(refocus) { setOpen(false); setTerm(""); setActive(-1); if (refocus && trigger.current) trigger.current.focus(); }
    useEffect(function () {
      function onDown(e) { if (box.current && !box.current.contains(e.target)) close(false); }
      document.addEventListener("mousedown", onDown);
      return function () { document.removeEventListener("mousedown", onDown); };
    }, []);
    useEffect(function () {
      if (open && props.searchable && search.current) { var id = setTimeout(function () { search.current && search.current.focus(); }, 50); return function () { clearTimeout(id); }; }
    }, [open, props.searchable]);

    var filtered = options.filter(function (x) { return matchesSearch(x.label, term); });
    var custom = props.allowCustom && term.trim() !== "" && !options.some(function (x) { return foldForSearch(x.label) === foldForSearch(term); });
    var rows = filtered.map(function (x) { return { value: x.value, label: x.label, icon: x.icon }; });
    if (custom) rows.push({ value: term.trim(), label: "Use “" + term.trim() + "”", custom: true });

    function pick(row) { if (props.onChange) props.onChange(row.value); close(true); }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(true); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!open) { setOpen(true); return; }
        var n = rows.length; if (!n) return;
        setActive(function (i) { return e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n; });
      }
      if (e.key === "Enter" && open && active >= 0 && rows[active]) { e.preventDefault(); pick(rows[active]); }
    }

    return h("div", { className: cx("mls-select", props.className), ref: box, onKeyDown: onKey },
      props.label && h("div", { className: "mls-label", id: labelId }, props.label),
      h("button", {
        type: "button", ref: trigger, className: cx("mls-select__trigger", { "is-open": open }), disabled: props.disabled,
        "aria-haspopup": "listbox", "aria-expanded": open, "aria-controls": listId, "aria-labelledby": props.label ? labelId : undefined,
        onClick: function () { if (open) close(false); else setOpen(true); }
      },
        h("span", { className: "mls-select__value" },
          selected && selected.icon && h("span", { className: "mls-select__icon" }, selected.icon),
          h("span", { className: cx("mls-truncate", { "is-placeholder": !selected && !props.value }) },
            selected ? selected.label : (props.value || props.placeholder || "Select an option"))),
        h(Icon, { name: "chevronDown", className: "mls-select__chevron" })),
      open && h("div", { className: "mls-select__menu" },
        props.searchable && h("div", { className: "mls-select__search" },
          h(Icon, { name: "search", size: 12 }),
          h("input", { ref: search, type: "text", value: term, placeholder: "Search...", "aria-label": "Search options",
            onChange: function (e) { setTerm(e.target.value); setActive(0); } })),
        h("div", { className: "mls-select__list", role: "listbox", id: listId },
          rows.length === 0
            ? h("div", { className: "mls-select__empty" }, "No options found")
            : rows.map(function (row, i) {
              var isSel = !row.custom && row.value === props.value;
              return h("div", {
                key: (row.custom ? "custom:" : "") + row.value, role: "option", "aria-selected": isSel,
                className: cx("mls-select__option", { "is-selected": isSel, "is-active": i === active }),
                onMouseEnter: function () { setActive(i); }, onClick: function () { pick(row); }
              }, row.icon && h("span", { className: "mls-select__icon" }, row.icon), h("span", { className: "mls-truncate" }, row.label));
            }))));
  }

  /* ---------- StatusBadge (utils/shipment-status.ts + components/invoice/InvoiceStatusBadge.tsx) ---------- */
  var SHIPMENT_STATUS_LABELS = {
    CREATED: "Awaiting Payment", PAID: "Preparing Label", AWAITING_FULFILLMENT: "Ready to Send", PICKUP_SCHEDULED: "Pickup Scheduled",
    AWAITING_DROPOFF: "Awaiting Drop-off", AWAITING_HUB_CONFIRMATION: "In Transit", LEG2_PENDING: "In Transit", LEG2_CREATED: "In Transit",
    AWAITING_MLS_COLLECTION: "Awaiting Collection", AT_HUB: "In Transit", CANCELLED: "Cancelled", IN_TRANSIT: "In Transit",
    DELIVERED: "Delivered", COMPLETED: "Completed", FAILED: "Failed", PAYMENT_FAILED: "Payment Failed", CREATION_FAILED: "Needs Attention"
  };
  var SHIPMENT_STATUS_TONES = {
    CREATED: "warning", PAID: "info", AWAITING_FULFILLMENT: "info", PICKUP_SCHEDULED: "info", AWAITING_DROPOFF: "info",
    AWAITING_HUB_CONFIRMATION: "info", LEG2_PENDING: "info", LEG2_CREATED: "info", AWAITING_MLS_COLLECTION: "info", AT_HUB: "info",
    CANCELLED: "neutral", IN_TRANSIT: "info", DELIVERED: "success", COMPLETED: "success", FAILED: "danger", PAYMENT_FAILED: "danger", CREATION_FAILED: "danger"
  };
  var SHIPMENT_STATUS_ICONS = {
    CREATED: "creditCard", PAID: "fileText", AWAITING_FULFILLMENT: "package", PICKUP_SCHEDULED: "calendar", AWAITING_DROPOFF: "mapPin",
    AWAITING_HUB_CONFIRMATION: "truck", LEG2_PENDING: "truck", LEG2_CREATED: "truck", AWAITING_MLS_COLLECTION: "inbox", AT_HUB: "truck",
    CANCELLED: "slash", IN_TRANSIT: "truck", DELIVERED: "checkCircle", COMPLETED: "checkCircle", FAILED: "xCircle", PAYMENT_FAILED: "creditCard", CREATION_FAILED: "alert"
  };
  var TONE_ICONS = { info: "info", success: "checkCircle", warning: "clock", danger: "alertCircle", neutral: "circle", pending: "clock", expired: "alertCircle", paid: "checkCircle" };
  var INVOICE = { PENDING: ["Pending", "pending", "clock"], EXPIRED: ["Expired", "expired", "alertCircle"], PAID: ["Paid", "paid", "checkCircle"] };
  function titleCase(s) { return String(s).toLowerCase().split("_").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" "); }

  function StatusBadge(props) {
    var status = props.status || "";
    var label, tone, iconName;
    if (props.kind === "invoice") {
      var inv = INVOICE[status];
      label = props.label || (inv ? inv[0] : titleCase(status));
      tone = props.tone || (inv ? inv[1] : "neutral");
      iconName = inv && !props.tone ? inv[2] : TONE_ICONS[tone];
    } else {
      label = props.label || SHIPMENT_STATUS_LABELS[status] || (status ? titleCase(status) : "Unknown");
      tone = props.tone || SHIPMENT_STATUS_TONES[status] || "neutral";
      iconName = (!props.tone && SHIPMENT_STATUS_ICONS[status]) || TONE_ICONS[tone];
    }
    var size = props.small ? 12 : 16;
    var icon = props.icon || h(Icon, { name: iconName || "circle", size: size, strokeWidth: 2.25 });
    return h("span", {
      className: cx("mls-badge", "mls-badge--" + tone, { "mls-badge--sm": props.small }, props.className),
      role: "status", "aria-label": (props.kind === "invoice" ? "Invoice" : "Shipment") + " status: " + label
    }, h("span", { className: "mls-badge__icon", "aria-hidden": "true" }, icon), h("span", { className: "mls-badge__label" }, label));
  }

  /* ---------- VerticalTimeline (components/shipment/vertical-timeline.tsx) ---------- */
  function VerticalTimeline(props) {
    var steps = props.steps || [];
    return h("ol", { className: cx("mls-timeline", props.className) }, steps.map(function (step, i) {
      return h("li", { key: step.id, className: cx("mls-timeline__step", "is-" + step.status), "aria-current": step.status === "current" ? "step" : undefined },
        i !== steps.length - 1 && h("span", { className: "mls-timeline__line", "aria-hidden": "true" }),
        h("span", { className: "mls-timeline__dot" },
          step.status === "completed" ? h(Icon, { name: "checkCircle", size: 20 })
            : step.status === "current" ? h(Icon, { name: "circle", size: 14, fill: "currentColor" })
              : h(Icon, { name: "circle", size: 14 })),
        h("span", { className: "mls-timeline__text" },
          h("span", { className: "mls-timeline__label" }, step.label),
          step.status === "current" && h("span", { className: "mls-timeline__meta" }, "In Progress"),
          step.status === "completed" && h("span", { className: "mls-sr-only" }, " (completed)")));
    }));
  }

  /* ---------- TierSelection (components/shipment/tier-selection.tsx) ---------- */
  var TIER_KEYS = ["fastest", "balanced", "economy"];
  var TIER_PRESENTATION = {
    fastest: { blurb: "Quickest delivery available", icon: "zap" },
    balanced: { blurb: "Best value for the speed", icon: "award" },
    economy: { blurb: "Lowest price, takes longer", icon: "tag" }
  };
  function formatTransit(tier) {
    var min = tier.transitDaysMin, max = tier.transitDaysMax;
    if (!isFinite(min) || !isFinite(max) || min == null || max == null) return tier.deliveryDescription || "Standard delivery";
    if (min === max) return min + " business day" + (min === 1 ? "" : "s");
    return min + "-" + max + " business days";
  }
  function formatCurrency(amount, currency) {
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency: currency || "EUR" }).format(amount); }
    catch (e) { return amount + " " + (currency || ""); }
  }

  function TierSelection(props) {
    if (props.isLoading) {
      return h("div", { className: "mls-tiers", "aria-busy": "true" }, [1, 2, 3].map(function (i) { return h("div", { key: i, className: "mls-tier-skeleton" }); }));
    }
    var tiers = props.tiers || {};
    var available = TIER_KEYS.filter(function (k) { return tiers[k]; }).map(function (k) { return { key: k, tier: tiers[k] }; });
    if (available.length === 0) {
      var errs = (props.errors || []).filter(function (e) { return e.hasError && e.details; });
      return h("div", { className: "mls-tiers-empty" },
        h("div", { className: "mls-tiers-empty__icon" }, h(Icon, { name: "truck", size: 24 })),
        h("h3", null, props.hasRates ? "No Bookable Options" : "No Services Available"),
        h("p", null, props.hasRates
          ? "We found pricing for this route but couldn't assemble a bookable option. Please try again shortly or contact support."
          : "We couldn't find any shipping services for this route and weight. Please check your address and package details."),
        errs.length > 0 && h("ul", { className: "mls-tiers-empty__errors" }, errs.map(function (e, i) { return h("li", { key: i }, e.details); })),
        props.onBack && h(Button, { variant: "ghost", onClick: props.onBack }, "Go Back"));
    }
    return h("div", { className: "mls-tiers", role: "radiogroup", "aria-label": "Shipping options" }, available.map(function (a) {
      var tier = a.tier, pres = TIER_PRESENTATION[a.key];
      var isSel = props.selectedRoutingRef === tier.routingRef;
      return h("button", {
        key: tier.routingRef, type: "button", role: "radio", "aria-checked": isSel,
        className: cx("mls-tier", { "is-selected": isSel }), onClick: function () { props.onSelect && props.onSelect(tier); }
      },
        h("span", { className: "mls-tier__main" },
          h("span", { className: "mls-tier__title" },
            h("span", { className: "mls-tier__icon" }, h(Icon, { name: pres.icon, size: 14 })),
            tier.label,
            isSel && h("span", { className: "mls-tier__chip" }, "Selected")),
          h("span", { className: "mls-tier__transit" }, h(Icon, { name: "clock", size: 14 }), formatTransit(tier)),
          h("span", { className: "mls-tier__blurb" }, pres.blurb),
          tier.warnings && tier.warnings.length > 0 && h("span", { className: "mls-tier__warnings" }, tier.warnings.map(function (w, i) {
            return h("span", { key: i, className: "mls-tier__warning" }, h(Icon, { name: "alert", size: 12 }), h("span", null, w));
          }))),
        h("span", { className: "mls-tier__price" },
          h("span", { className: "mls-tier__amount" }, formatCurrency(tier.actualPrice, tier.currency)),
          h("span", { className: "mls-tier__caption" }, "Est. Total")));
    }));
  }

  /* ---------- BrushHighlight (new: replaces the flat marker bar) ---------- */
  // Three hand-tuned brush strokes in a 300x44 box: a loaded, blunt start, ragged edges, a gentle curve
  // and a dry, streaky tail. Stretched to the word's width; the streaks are cut out with a mask.
  var BRUSH_STROKES = [{"d": "M0.0 18.0 L3.3 16.0 L6.7 14.5 L10.0 12.8 L13.3 12.8 L16.7 12.4 L20.0 11.8 L23.3 10.9 L26.7 9.7 L30.0 9.6 L33.3 9.3 L36.7 9.2 L40.0 8.9 L43.3 8.5 L46.7 8.8 L50.0 8.3 L53.3 8.1 L56.7 7.5 L60.0 7.4 L63.3 7.9 L66.7 7.8 L70.0 7.8 L73.3 7.0 L76.7 6.7 L80.0 6.5 L83.3 5.9 L86.7 5.6 L90.0 5.2 L93.3 5.6 L96.7 6.0 L100.0 5.7 L103.3 5.5 L106.7 5.0 L110.0 5.4 L113.3 5.6 L116.7 5.7 L120.0 5.9 L123.3 5.9 L126.7 6.5 L130.0 6.1 L133.3 5.5 L136.7 5.0 L140.0 4.6 L143.3 5.0 L146.7 4.8 L150.0 4.6 L153.3 4.4 L156.7 4.1 L160.0 4.4 L163.3 3.7 L166.7 3.6 L170.0 3.6 L173.3 4.1 L176.7 4.8 L180.0 4.4 L183.3 4.3 L186.7 3.9 L190.0 3.8 L193.3 3.8 L196.7 3.1 L200.0 3.2 L203.3 3.2 L206.7 3.6 L210.0 3.4 L213.3 2.7 L216.7 2.6 L220.0 2.5 L223.3 3.2 L226.7 3.5 L230.0 3.6 L233.3 4.3 L236.7 4.5 L240.0 5.1 L243.3 4.7 L246.7 4.5 L250.0 4.9 L253.3 5.2 L256.7 5.9 L260.0 5.6 L263.3 5.6 L266.7 6.3 L270.0 6.7 L273.3 7.4 L276.7 7.6 L280.0 8.6 L283.3 10.0 L286.7 11.3 L290.0 12.6 L293.3 13.1 L296.7 14.6 L300.0 16.5 L300.0 18.9 L296.7 20.3 L293.3 21.2 L290.0 21.8 L286.7 22.5 L283.3 23.9 L280.0 24.4 L276.7 24.8 L273.3 24.7 L270.0 24.8 L266.7 25.6 L263.3 25.7 L260.0 25.9 L256.7 25.8 L253.3 26.2 L250.0 26.8 L246.7 26.4 L243.3 26.3 L240.0 25.8 L236.7 26.0 L233.3 26.4 L230.0 26.1 L226.7 26.1 L223.3 25.7 L220.0 25.8 L216.7 25.4 L213.3 24.5 L210.0 24.2 L206.7 23.9 L203.3 24.6 L200.0 24.7 L196.7 24.5 L193.3 24.6 L190.0 24.4 L186.7 24.9 L183.3 24.7 L180.0 24.7 L176.7 25.0 L173.3 25.4 L170.0 26.1 L166.7 25.6 L163.3 25.3 L160.0 25.0 L156.7 25.0 L153.3 25.4 L150.0 25.0 L146.7 25.3 L143.3 25.7 L140.0 26.1 L136.7 26.4 L133.3 25.9 L130.0 26.2 L126.7 26.5 L123.3 27.3 L120.0 27.8 L116.7 27.7 L113.3 28.2 L110.0 28.1 L106.7 28.3 L103.3 27.9 L100.0 27.3 L96.7 27.7 L93.3 27.8 L90.0 28.3 L86.7 28.1 L83.3 27.7 L80.0 27.9 L76.7 27.8 L73.3 28.2 L70.0 28.1 L66.7 28.4 L63.3 29.3 L60.0 29.6 L56.7 29.9 L53.3 29.3 L50.0 29.2 L46.7 29.5 L43.3 29.5 L40.0 29.9 L36.7 29.5 L33.3 30.0 L30.0 30.3 L26.7 30.2 L23.3 30.1 L20.0 29.8 L16.7 30.6 L13.3 31.3 L10.0 31.8 L6.7 31.4 L3.3 30.2 L0.0 29.3 Z", "streaks": ["M226.7 7.4 L242.1 7.7 L257.6 8.1 L273.1 9.8 L288.5 12.6 L304.0 15.8", "M209.5 7.6 L228.4 7.9 L247.3 8.3 L266.2 9.3 L285.1 12.3 L304.0 15.9", "M246.3 13.9 L257.9 14.2 L269.4 14.7 L280.9 15.4 L292.5 16.2 L304.0 17.0", "M216.2 8.6 L233.7 8.9 L251.3 9.3 L268.9 10.4 L286.4 13.0 L304.0 16.0", "M252.4 17.3 L262.7 17.6 L273.0 17.6 L283.4 17.6 L293.7 17.5 L304.0 17.6", "M224.8 16.0 L240.7 16.2 L256.5 16.6 L272.3 16.9 L288.2 17.1 L304.0 17.4", "M64.2 24.1 L80.1 23.2 L96.0 22.4 L111.9 21.8 L127.8 21.3", "M73.0 15.3 L80.6 14.9 L88.1 14.6 L95.7 14.2 L103.3 13.9", "M133.5 13.1 L141.7 12.9 L150.0 12.7 L158.3 12.6 L166.6 12.4"], "vb": "0 2.0 300 30.3"}, {"d": "M0.0 16.2 L3.3 14.0 L6.7 13.3 L10.0 13.0 L13.3 13.1 L16.7 13.5 L20.0 13.1 L23.3 13.5 L26.7 13.6 L30.0 13.5 L33.3 13.5 L36.7 13.3 L40.0 14.0 L43.3 14.0 L46.7 13.6 L50.0 13.1 L53.3 12.4 L56.7 12.6 L60.0 12.4 L63.3 12.4 L66.7 12.5 L70.0 12.6 L73.3 13.2 L76.7 12.9 L80.0 12.8 L83.3 12.5 L86.7 12.8 L90.0 13.5 L93.3 13.5 L96.7 13.7 L100.0 13.4 L103.3 13.4 L106.7 13.4 L110.0 12.7 L113.3 12.6 L116.7 12.4 L120.0 13.1 L123.3 13.5 L126.7 13.2 L130.0 13.3 L133.3 13.0 L136.7 13.5 L140.0 13.7 L143.3 13.6 L146.7 14.1 L150.0 14.3 L153.3 14.9 L156.7 14.6 L160.0 13.9 L163.3 13.6 L166.7 13.2 L170.0 13.6 L173.3 13.1 L176.7 12.9 L180.0 13.0 L183.3 12.8 L186.7 12.9 L190.0 12.0 L193.3 11.8 L196.7 11.9 L200.0 12.3 L203.3 12.8 L206.7 12.3 L210.0 12.3 L213.3 12.0 L216.7 11.8 L220.0 11.5 L223.3 10.6 L226.7 10.7 L230.0 10.7 L233.3 10.8 L236.7 10.5 L240.0 9.5 L243.3 9.5 L246.7 9.3 L250.0 9.5 L253.3 9.4 L256.7 9.3 L260.0 10.1 L263.3 10.2 L266.7 10.9 L270.0 10.8 L273.3 10.9 L276.7 11.8 L280.0 12.3 L283.3 13.2 L286.7 13.4 L290.0 14.0 L293.3 14.9 L296.7 15.4 L300.0 16.7 L300.0 19.3 L296.7 21.2 L293.3 22.9 L290.0 23.8 L286.7 25.1 L283.3 26.6 L280.0 27.3 L276.7 28.1 L273.3 28.2 L270.0 29.1 L266.7 30.2 L263.3 31.0 L260.0 31.2 L256.7 30.7 L253.3 31.0 L250.0 30.8 L246.7 30.5 L243.3 30.4 L240.0 30.1 L236.7 31.1 L233.3 31.5 L230.0 31.7 L226.7 31.8 L223.3 31.6 L220.0 32.3 L216.7 32.5 L213.3 32.8 L210.0 33.1 L206.7 33.4 L203.3 34.3 L200.0 34.0 L196.7 33.9 L193.3 33.4 L190.0 33.4 L186.7 34.0 L183.3 33.9 L180.0 34.2 L176.7 34.2 L173.3 34.7 L170.0 35.1 L166.7 34.7 L163.3 34.8 L160.0 34.8 L156.7 35.7 L153.3 36.3 L150.0 36.1 L146.7 36.2 L143.3 35.8 L140.0 35.9 L136.7 35.5 L133.3 34.9 L130.0 34.9 L126.7 34.8 L123.3 35.4 L120.0 35.0 L116.7 34.4 L113.3 34.2 L110.0 34.0 L106.7 34.5 L103.3 34.3 L100.0 34.5 L96.7 34.8 L93.3 35.0 L90.0 35.3 L86.7 34.4 L83.3 34.1 L80.0 33.9 L76.7 34.0 L73.3 34.3 L70.0 33.7 L66.7 33.7 L63.3 33.6 L60.0 33.5 L56.7 33.3 L53.3 32.7 L50.0 33.1 L46.7 33.5 L43.3 34.1 L40.0 34.3 L36.7 33.9 L33.3 34.1 L30.0 33.9 L26.7 34.0 L23.3 33.7 L20.0 33.3 L16.7 33.8 L13.3 33.6 L10.0 33.3 L6.7 31.5 L3.3 29.5 L0.0 27.8 Z", "streaks": ["M216.8 22.4 L234.2 21.7 L251.7 20.9 L269.1 20.0 L286.6 18.9 L304.0 17.7", "M223.6 14.1 L239.6 13.5 L255.7 12.8 L271.8 13.1 L287.9 14.5 L304.0 16.2", "M208.5 24.0 L227.6 23.3 L246.7 22.4 L265.8 21.4 L284.9 19.8 L304.0 18.0", "M216.6 27.1 L234.1 26.3 L251.6 25.5 L269.0 24.1 L286.5 21.5 L304.0 18.6", "M207.1 18.3 L226.5 17.7 L245.9 16.9 L265.2 16.1 L284.6 16.4 L304.0 16.9", "M241.9 29.2 L254.3 28.5 L266.8 27.4 L279.2 25.0 L291.6 22.1 L304.0 19.2", "M115.4 28.7 L122.1 28.7 L128.7 28.7 L135.3 28.7 L142.0 28.6", "M104.8 22.2 L112.3 22.2 L119.9 22.2 L127.4 22.2 L135.0 22.1", "M93.2 29.6 L101.2 29.7 L109.1 29.7 L117.1 29.7 L125.1 29.6"], "vb": "0 8.8 300 28.0"}, {"d": "M0.0 11.1 L3.3 9.4 L6.7 7.5 L10.0 6.3 L13.3 6.4 L16.7 6.2 L20.0 6.4 L23.3 5.9 L26.7 6.1 L30.0 6.1 L33.3 5.5 L36.7 5.2 L40.0 4.5 L43.3 5.0 L46.7 5.5 L50.0 5.7 L53.3 5.9 L56.7 5.7 L60.0 6.3 L63.3 6.3 L66.7 6.2 L70.0 6.2 L73.3 6.2 L76.7 7.1 L80.0 7.1 L83.3 6.8 L86.7 6.3 L90.0 5.8 L93.3 6.1 L96.7 5.7 L100.0 5.7 L103.3 5.6 L106.7 5.9 L110.0 6.5 L113.3 6.0 L116.7 5.8 L120.0 5.5 L123.3 5.9 L126.7 6.5 L130.0 6.3 L133.3 6.5 L136.7 6.3 L140.0 6.4 L143.3 6.2 L146.7 5.4 L150.0 5.2 L153.3 5.0 L156.7 5.6 L160.0 5.8 L163.3 5.5 L166.7 5.6 L170.0 5.4 L173.3 6.0 L176.7 5.9 L180.0 6.0 L183.3 6.7 L186.7 7.2 L190.0 8.1 L193.3 7.8 L196.7 7.6 L200.0 7.7 L203.3 7.7 L206.7 8.2 L210.0 7.9 L213.3 8.2 L216.7 8.6 L220.0 8.8 L223.3 9.0 L226.7 8.4 L230.0 8.6 L233.3 9.1 L236.7 9.8 L240.0 10.6 L243.3 10.4 L246.7 11.0 L250.0 11.2 L253.3 11.3 L256.7 11.2 L260.0 10.7 L263.3 11.3 L266.7 12.0 L270.0 12.9 L273.3 13.2 L276.7 13.2 L280.0 14.0 L283.3 14.6 L286.7 15.6 L290.0 16.3 L293.3 17.5 L296.7 19.6 L300.0 21.6 L300.0 23.0 L296.7 24.5 L293.3 25.4 L290.0 27.1 L286.7 28.2 L283.3 28.8 L280.0 29.4 L276.7 29.6 L273.3 30.5 L270.0 30.6 L266.7 30.8 L263.3 31.2 L260.0 31.2 L256.7 31.8 L253.3 31.2 L250.0 30.7 L246.7 30.3 L243.3 30.1 L240.0 30.6 L236.7 30.3 L233.3 30.6 L230.0 30.7 L226.7 31.0 L223.3 31.2 L220.0 30.5 L216.7 30.2 L213.3 30.0 L210.0 30.2 L206.7 30.4 L203.3 29.7 L200.0 29.6 L196.7 29.0 L193.3 28.8 L190.0 28.3 L186.7 27.5 L183.3 27.6 L180.0 27.7 L176.7 28.3 L173.3 28.1 L170.0 27.7 L166.7 27.7 L163.3 27.5 L160.0 27.8 L156.7 27.5 L153.3 27.4 L150.0 27.8 L146.7 27.8 L143.3 27.9 L140.0 26.9 L136.7 26.5 L133.3 26.4 L130.0 26.4 L126.7 26.8 L123.3 26.5 L120.0 26.9 L116.7 27.2 L113.3 27.3 L110.0 27.3 L106.7 26.8 L103.3 27.3 L100.0 27.8 L96.7 28.2 L93.3 28.4 L90.0 27.8 L86.7 28.0 L83.3 27.7 L80.0 27.4 L76.7 27.0 L73.3 26.6 L70.0 27.2 L66.7 27.3 L63.3 27.3 L60.0 26.9 L56.7 26.4 L53.3 26.8 L50.0 26.7 L46.7 27.0 L43.3 26.9 L40.0 27.2 L36.7 27.7 L33.3 27.4 L30.0 27.1 L26.7 26.2 L23.3 26.1 L20.0 26.4 L16.7 26.2 L13.3 26.3 L10.0 25.6 L6.7 24.9 L3.3 23.7 L0.0 21.5 Z", "streaks": ["M206.5 17.3 L226.0 18.0 L245.5 18.9 L265.0 19.9 L284.5 21.3 L304.0 23.0", "M230.3 15.0 L245.0 15.6 L259.8 16.4 L274.5 18.0 L289.3 20.1 L304.0 22.4", "M214.9 11.2 L232.8 12.0 L250.6 12.9 L268.4 14.4 L286.2 17.9 L304.0 21.8", "M232.2 21.9 L246.6 22.6 L260.9 23.2 L275.3 23.5 L289.6 23.6 L304.0 23.7", "M234.5 15.2 L248.4 15.8 L262.3 16.5 L276.2 18.2 L290.1 20.3 L304.0 22.4", "M205.3 23.5 L225.1 24.2 L244.8 25.0 L264.5 25.8 L284.3 25.1 L304.0 24.2", "M122.8 20.2 L132.9 20.4 L143.0 20.5 L153.1 20.7 L163.1 21.0", "M146.1 12.8 L156.2 13.0 L166.2 13.2 L176.3 13.5 L186.3 13.8", "M68.7 11.4 L84.5 11.4 L100.3 11.4 L116.1 11.6 L131.8 11.8"], "vb": "0 4.0 300 28.3"}];
  var THICKNESS = { thin: "0.26em", regular: "0.38em", bold: "0.54em", full: "1.05em" };
  function resolveColor(c) {
    if (!c) return "var(--brand-yellow)";
    if (/[#(]/.test(c) || c.indexOf("var") === 0) return c;
    return "var(--" + c.replace(/^--/, "") + ", " + c + ")";
  }
  function BrushHighlight(props) {
    var rawId = useId();
    var maskId = "mls-brush-" + String(rawId).replace(/[^A-Za-z0-9_-]/g, "");
    var n = Math.max(1, Math.min(BRUSH_STROKES.length, props.variant || 1));
    var stroke = BRUSH_STROKES[n - 1];
    var style = Object.assign({}, props.style, {
      "--mls-brush-color": resolveColor(props.color),
      "--mls-brush-height": THICKNESS[props.thickness] || THICKNESS.regular
    });
    return h("span", { className: cx("mls-brush", props.flip && "mls-brush--flip", props.className), style: style },
      h("svg", { className: cx("mls-brush__stroke", props.thickness === "full" && "mls-brush__stroke--full"), viewBox: stroke.vb, preserveAspectRatio: "none", "aria-hidden": "true", focusable: "false" },
        h("defs", null, h("mask", { id: maskId, maskUnits: "userSpaceOnUse", x: -10, y: -20, width: 320, height: 90 },
          h("rect", { x: -10, y: -20, width: 320, height: 90, fill: "#fff" }),
          stroke.streaks.map(function (d, i) { return h("path", { key: i, d: d, fill: "none", stroke: "#000", strokeWidth: i >= 6 ? 0.8 : (i % 2 ? 1.1 : 1.8), strokeLinecap: "round" }); }))),
        h("path", { d: stroke.d, fill: "currentColor", mask: "url(#" + maskId + ")" })),
      h("span", { className: "mls-brush__text" }, props.children));
  }

  /* ---------- MarkerHeading (components/landing/marker-heading.tsx) ---------- */
  function MarkerHeading(props) {
    return h(props.as || "h1", { className: cx("mls-marker-heading", props.className) },
      props.children, " ",
      h(BrushHighlight, { color: props.markerColor, variant: props.brush, thickness: props.thickness }, props.marker));
  }

  /* ---------- Eyebrow (components/landing/eyebrow.tsx) ---------- */
  function Eyebrow(props) {
    return h("div", { className: cx("mls-eyebrow", props.className) }, props.children);
  }

  /* ---------- StatTile (components/landing/stat-tile.tsx) ---------- */
  function StatTile(props) {
    var tone = props.tone || "blue";
    return h("div", { className: cx("mls-stat", "mls-stat--" + tone, props.className) },
      h("span", { className: "mls-stat__chip", "aria-hidden": "true" }, props.icon),
      h("div", { className: "mls-stat__value" }, props.value),
      h("div", { className: "mls-stat__label" }, props.label),
      props.sublabel && h("div", { className: "mls-stat__sub" }, props.sublabel));
  }

  window.MLS = {
    Button: Button, Input: Input, PasswordInput: PasswordInput, Select: Select, StatusBadge: StatusBadge,
    VerticalTimeline: VerticalTimeline, TierSelection: TierSelection, MarkerHeading: MarkerHeading, BrushHighlight: BrushHighlight, Eyebrow: Eyebrow, StatTile: StatTile,
    Icon: Icon,
    SHIPMENT_STATUS_LABELS: SHIPMENT_STATUS_LABELS, SHIPMENT_STATUS_TONES: SHIPMENT_STATUS_TONES, SHIPMENT_STATUS_ICONS: SHIPMENT_STATUS_ICONS, foldForSearch: foldForSearch
  };
})();
