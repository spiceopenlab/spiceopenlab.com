// The site's theme, in one module: the only file that names it, imports a stylesheet or imports a themes package. This copy of
// the site is drawn in the design kit's open theme, Salt, with Salt's own faces; the live site swaps this one file for its own
// theme. Every name it exports is part of that contract: THEME, MODE, STORAGE_KEY, TYPE_CREDIT, THEME_NOTE and SiteTheme. THEME
// is the lab's; a tool's own host gives SiteTheme its tool's theme, which this module also loads.
import { ThemeProvider } from '@spiceopenlab/ui/theme-provider';
import type { ReactNode } from 'react';
// The kit's foundation in the kit's order: Salt's scale and colours, Salt's faces, the kit's reset and parts, then each open
// project's theme, made by the kit's createTheme (vendor/project-themes), for the regions that wear it.
import '@spiceopenlab/tokens/salt.css';
import '@spiceopenlab/tokens/fonts.css';
import '@spiceopenlab/ui/reset.css';
import '@spiceopenlab/ui/styles.css';
import '@spiceopenlab-site/design/pepper.css';
import '@spiceopenlab-site/design/tabrika.css';
import '@spiceopenlab-site/design/thali.css';

/** The theme `<html>` carries and the pre-paint script and the provider default to. */
export const THEME = 'salt';

/** The mode a reader who chose nothing sees, JavaScript or not: dark first; the theme switch still offers light and system. */
export const MODE = 'dark';

/** Where the reader's light or dark choice is kept. */
export const STORAGE_KEY = 'spiceopenlab-theme';

/** The type credit the footer shows, when the theme's faces ask for one. Salt's faces ask for none on the page. */
export const TYPE_CREDIT: string | null = null;

/** The line under the design system's specimens: which theme the reader sees. */
export const THEME_NOTE = "Shown in Thali's own theme, made with its createTheme. The open kit ships the neutral Salt theme.";

/** The provider every page sits in once: the kit's own, in Salt. `theme` is the host's: a tool's own on its site, THEME when absent. */
export function SiteTheme({ theme = THEME, children }: { theme?: string; children: ReactNode }) {
  return (
    <ThemeProvider theme={theme} mode={MODE} storageKey={STORAGE_KEY}>
      {children}
    </ThemeProvider>
  );
}
