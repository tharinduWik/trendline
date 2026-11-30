import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Trendline — Design System & Component Showcase',
  description:
    'Internal design tokens, editorial primitives, UI components, and brand guidelines showcase.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemLayout({ children }: { children: React.ReactNode }) {
  // Production isolation: ensure /design-system is strictly unavailable in production
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DESIGN_SYSTEM !== 'true') {
    notFound();
  }
  return <>{children}</>;
}
