import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');
  const indexable = process.env.APP_ENV === 'production' && process.env.DEMO_MODE !== 'true';
  return {
    rules: indexable
      ? [
          {
            userAgent: '*',
            allow: '/',
            disallow: [
              '/admin/',
              '/account/',
              '/saved',
              '/login',
              '/register',
              '/search',
              '/design-system',
            ],
          },
        ]
      : [{ userAgent: '*', disallow: '/' }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
