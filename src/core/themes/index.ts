import type { ComponentType, ReactNode } from 'react';
import type { ShowcaseItem } from '@/core/modules';

/** Frame around every themed public page. Sets --site-header-h so full-height pages can subtract it. */
export type LayoutProps = {
  siteName: string;
  logoUrl: string | null;
  actions: ReactNode;
  children: ReactNode;
};

export type HomeProps = { intro: string; items: ShowcaseItem[] };

export type ThemeManifest = {
  id: string;
  /** Scope of the theme's CSS variables, plus its font variables. */
  className: string;
  Layout: ComponentType<LayoutProps>;
  Home: ComponentType<HomeProps>;
};
