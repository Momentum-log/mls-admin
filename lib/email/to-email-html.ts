const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

/**
 * Validates that an inline email image `src` is either an `https://` URL or a
 * base64-encoded raster image (`png`, `jpeg`, `webp`, `gif`). Rejects SVG data
 * URIs, `javascript:`, `http:`, and any other unsafe scheme.
 */
export function isSafeEmailImageSrc(src: string | null | undefined): boolean {
  if (!src) return false;
  const trimmed = src.trim();
  if (!trimmed) return false;

  if (SAFE_RASTER_DATA_URI_RE.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Tidies the editor's HTML for email clients before it is previewed or sent.
 *
 * The editor wraps list items and quotes in `<p>`, which the email layout
 * spaces like body paragraphs; inline margins keep those tight. An empty
 * paragraph (a blank line in the editor) collapses in most clients, so it
 * gets a line break to keep its height. Inline `<img>` elements are validated
 * against `isSafeEmailImageSrc` (unsafe images are stripped) and normalized
 * with responsive max-width styling.
 */
export function toEmailHtml(editorHtml: string): string {
  if (typeof window === "undefined") return editorHtml;

  const doc = new DOMParser().parseFromString(
    `<body>${editorHtml}</body>`,
    "text/html",
  );

  doc.querySelectorAll("li > p").forEach((p) => {
    (p as HTMLElement).style.margin = "0";
  });
  doc.querySelectorAll("blockquote > p:last-child").forEach((p) => {
    (p as HTMLElement).style.marginBottom = "0";
  });
  doc.querySelectorAll("p:empty").forEach((p) => {
    p.appendChild(doc.createElement("br"));
  });
  doc.querySelectorAll("img").forEach((img) => {
    const el = img as HTMLImageElement;
    if (!isSafeEmailImageSrc(el.getAttribute("src"))) {
      el.remove();
      return;
    }
    el.style.maxWidth = "100%";
    el.style.height = "auto";
    el.style.borderRadius = "8px";
    el.style.display = "block";
  });

  return doc.body.innerHTML;
}
