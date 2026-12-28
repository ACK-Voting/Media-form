import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/pageMetadata';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      // Staff and member areas. They sit behind sign-in anyway; this only keeps
      // their login screens out of search results.
      disallow: ['/cms', '/media', '/api', '/login', '/register', '/portal', '/admin', '/forgot-password'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
