// The types of scripts/project-themes.mjs, for the tests and configs that import it.
import type { ThemeInput } from '@spiceopenlab/tokens/theme';

export declare const THEMES_DIR: string;
export declare function themeInputs(dir?: string): { slug: string; input: ThemeInput }[];
export declare function themeCss(input: ThemeInput): string;
export declare function themeProblems(dir?: string, options?: { write?: boolean }): string[];
export declare function writeThemes(): void;
