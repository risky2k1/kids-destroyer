import { Playpen_Sans } from 'next/font/google';
import type { ThemeManifest } from '@/core/themes';
import { Home } from './Home';
import { Layout } from './Layout';
import './theme.css';

const playpen = Playpen_Sans({
  variable: '--font-playpen',
  subsets: ['latin', 'vietnamese'],
  preload: false,
});

/** "Chồng vở": every project is a notebook on a wooden desk. */
export const notebooksTheme: ThemeManifest = {
  id: 'notebooks',
  className: `${playpen.variable} theme-notebooks`,
  Layout,
  Home,
};
