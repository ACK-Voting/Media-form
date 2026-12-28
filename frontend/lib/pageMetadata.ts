import type { Metadata } from 'next';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ackmmc.com').replace(/\/$/, '');
export const SITE_NAME = 'ACK Mombasa Memorial Cathedral';
export const TITLE_TEMPLATE = `%s | ${SITE_NAME}`;

const DEFAULT_IMAGE = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: SITE_NAME,
};

/** Trims a CMS description to a length search engines and chat apps show whole. */
export function toDescription(text: unknown, fallback: string): string {
  const clean = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (!clean) return fallback;
  return clean.length <= 160 ? clean : `${clean.slice(0, 157).replace(/\s+\S*$/, '')}…`;
}

/**
 * Title, description, canonical address and link preview for one public page.
 *
 * The pages themselves are client components and cannot export metadata, so each
 * route has a small server layout that calls this. The template is repeated on
 * every level because Next drops a parent's template at any layout that sets a
 * plain string title, which would leave nested pages without the site name.
 */
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  image?: string
): Metadata {
  const full = `${title} | ${SITE_NAME}`;
  const images = image ? [{ url: image, alt: title }] : [DEFAULT_IMAGE];
  return {
    title: { absolute: full, template: TITLE_TEMPLATE },
    description,
    alternates: { canonical: path },
    openGraph: {
      title: full,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'en_KE',
      type: 'website',
      images,
    },
    twitter: { card: 'summary_large_image', title: full, description, images: images.map((i) => i.url) },
  };
}
