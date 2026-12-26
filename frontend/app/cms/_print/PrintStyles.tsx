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
 * The resets also undo globals.css's existing @media print block, which was
 * written for the media-team registration form and force-borders every
 * <section>, injects a title before every <form>, and sets its own margins.
 * That block is left untouched so the registration form still prints as it does.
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

      /* The CMS chrome must not appear on paper. */
      aside, .no-print { display: none !important; }

      html, body {
        background: #fff !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      /* Undo the registration-form rules for this sheet only. */
      .print-root section {
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        margin: 0 !important;
        page-break-inside: auto;
      }

      /* Panel rules and table grids must survive the printer's colour policy. */
      .print-root, .print-root * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      /* One sheet per side, nothing after the last. */
      .print-root .sheet-page { page-break-after: always; }
      .print-root .sheet-page:last-child { page-break-after: auto; }
    }

    /* On screen, show the sheet at roughly its printed proportions so the
       secretary can check it before committing paper to it. */
    @media screen {
      .print-root { background: #f1f5f9; padding: 16px; }
      .print-root .sheet-page {
        background: #fff;
        margin: 0 auto 16px;
        box-shadow: 0 1px 6px rgba(0,0,0,.18);
        padding: 8mm;
      }
    }
  `;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
