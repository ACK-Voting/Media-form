'use client';

/**
 * Page geometry and print resets for a print-only CMS route.
 *
 * Rendered as a route-level <style> rather than added to globals.css for one
 * unavoidable reason: `@page` is document-level and cannot be scoped to a
 * selector, so the leaflet's "letter landscape" and the notices sheet's "A4
 * portrait" would overwrite each other if both lived in the global stylesheet.
 * Only one of these routes is ever mounted, so only one @page is ever active.
 *
 * On paper, everything except `.print-root` is removed and its ancestors lose
 * their spacing, so no part of the CMS (sidebar offset, header, minimum
 * heights) can shift the sheet or add a blank page.
 *
 * globals.css also has a print block, for the media-team registration form,
 * that restyles every <section>. Sheets avoid it by not using <section>.
 */
export default function PrintStyles({
  size,
  margin,
}: {
  size: string;
  margin: string;
}) {
  const css = `
    @media print {
      @page { size: ${size}; margin: ${margin}; }

      body *:not(:has(.print-root)):not(.print-root):not(.print-root *) {
        display: none !important;
      }
      html, body, body *:has(.print-root), .print-root {
        display: block !important;
        position: static !important;
        margin: 0 !important;
        padding: 0 !important;
        min-height: 0 !important;
        height: auto !important;
        width: auto !important;
        max-width: none !important;
        overflow: visible !important;
        background: #fff !important;
      }
      .print-root .no-print { display: none !important; }

      /* One sheet per side, nothing after the last. */
      .print-root .sheet-page { break-after: page; break-inside: avoid; }
      .print-root .sheet-page:last-child { break-after: auto; }
    }

    /* On screen, show the sheet at its printed size so it can be checked
       before committing paper to it. */
    @media screen {
      .print-root { background: #e2e8f0; padding: 16px; overflow-x: auto; }
      .print-root .sheet-page {
        background: #fff;
        margin: 0 auto 16px;
        box-shadow: 0 1px 6px rgba(0,0,0,.25);
      }
    }
  `;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
