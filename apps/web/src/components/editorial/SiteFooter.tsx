import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '../brand/BrandLogo';
import type { PublicTaxonomy } from '@/lib/public-api';

export function SiteFooter({ categories = [] }: { categories?: PublicTaxonomy[] }) {
  return (
    <footer className="w-full bg-zinc-950 text-zinc-300 border-t border-zinc-800 pt-12 pb-8 mt-16">
      <div className="max-w-7xl mx-auto px-4">
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-zinc-800">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo variant="full" size="md" />
            <p className="text-xs text-zinc-400 max-w-sm leading-relaxed font-sans">
              Trendline publishes human-reviewed entertainment reporting and cultural commentary
              through an accountable editorial workflow.
            </p>
            <div className="text-[11px] text-zinc-500 font-mono">
              United States entertainment edition.
            </div>
          </div>

          {/* Vertical 1 */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-3 font-sans">
              Coverage
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              {categories.map(category => (
                <li key={category.id}>
                  <Link href={`/category/${category.slug}`} className="hover:text-rose-500">
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Vertical 2 */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-3 font-sans">
              Memberships
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/plus" className="text-amber-400 font-semibold hover:underline">
                  Trendline Plus
                </Link>
              </li>
              <li>
                <Link href="/newsletters" className="hover:text-rose-500">
                  Daily Newsletter
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-rose-500">
                  Saved Stories
                </Link>
              </li>
            </ul>
          </div>

          {/* Vertical 3 */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-3 font-sans">
              Standards &amp; Legal
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              <li>
                <Link href="/about" className="hover:text-rose-500">
                  About Trendline
                </Link>
              </li>
              <li>
                <Link href="/editorial-standards" className="hover:text-rose-500">
                  Editorial Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-rose-500">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-rose-500">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/corrections" className="hover:text-rose-500">
                  Corrections Policy
                </Link>
              </li>
              <li>
                <Link href="/image-rights" className="hover:text-rose-500">
                  Copyright &amp; Image Rights
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-rose-500">
                  Contact Newsroom
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            &copy; {new Date().getFullYear()} Trendline. Publication identity pending launch review.
          </p>
          <p className="text-[11px] font-mono">
            Advertising and newsletter delivery are disabled in development.
          </p>
        </div>
      </div>
    </footer>
  );
}
