/**
 * Public branding configuration. Safe for frontend and public client consumption.
 * Does not contain any database strings, secrets, or server keys.
 */
export interface PublicBrandingConfig {
  brandName: string;
  tagline: string;
  siteDescription: string;
  primaryColor: string;
  logoUrl?: string;
  canonicalDomain?: string;
}

export const brandingConfig: PublicBrandingConfig = {
  brandName: 'Trendline',
  tagline: "Stay Ahead of What's Trending.",
  siteDescription:
    'AI-assisted celebrity news and entertainment publishing platform with human editorial approval.',
  primaryColor: '#0A0A0A',
  canonicalDomain: 'https://trendline.example',
};

export const defaultPorts = {
  web: 3000,
  api: 4000,
} as const;
