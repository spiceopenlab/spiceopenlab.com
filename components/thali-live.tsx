'use client';

import { Badge } from '@spiceopenlab/ui/badge';
import { Button } from '@spiceopenlab/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@spiceopenlab/ui/card';
import { Grid } from '@spiceopenlab/ui/grid';
import { Meter } from '@spiceopenlab/ui/meter';
import { Row } from '@spiceopenlab/ui/row';
import { Stack } from '@spiceopenlab/ui/stack';
import { Stat } from '@spiceopenlab/ui/stat';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@spiceopenlab/ui/tabs';
import { Tag } from '@spiceopenlab/ui/tag';
import { Text } from '@spiceopenlab/ui/text';
import { ThemeProvider } from '@spiceopenlab/ui/theme-provider';
import { type ReactNode, useState } from 'react';

// Thali's examples are Thali's own parts, rendered live by the site in the kit version it ships with: never a recording, which
// would drift from that version. One small settings card, drawn with the parts the design system's specimens use (Badge, Button,
// Card, Meter, Stat, Tag), shown three ways: above tabs that set its theme (thali-live), in the four themes side by side
// (thali-tokens), and in light and in dark side by side (thali-modes).

/** The themes the live card wears, in the tabs' order: Thali's own, the open kit's Salt, and the lab's two other tools'. */
export const LIVE_THEMES = [
  { value: 'thali', label: 'Thali' },
  { value: 'salt', label: 'Salt' },
  { value: 'pepper', label: 'Pepper' },
  { value: 'tabrika', label: 'Tabrika' },
] as const;

export type LiveTheme = (typeof LIVE_THEMES)[number]['value'];

const isLiveTheme = (value: string): value is LiveTheme => LIVE_THEMES.some((theme) => theme.value === value);

/**
 * The settings card, in the theme and mode of the scope around it. Its title is no heading, so the page's outline stays the
 * page's wherever the card is shown (a hero under the h1, a tile, a Spotlight).
 */
function LiveCard() {
  return (
    <Card inset="compact">
      <CardHeader>
        <Row gap={2} align="center" justify="between" wrap>
          <CardTitle as="div">Team</CardTitle>
          <Badge tone="info">Beta</Badge>
        </Row>
      </CardHeader>
      <CardContent>
        <Stack gap={3}>
          <Stat label="Open tasks" value="12" variant="quiet" />
          <Meter label="Storage" value={64} max={100} showValue />
          <Row gap={2} align="center" justify="between" wrap>
            <Tag tone="success" icon="check">
              Synced
            </Tag>
            <Button variant="primary" size="sm">
              Save
            </Button>
          </Row>
        </Stack>
      </CardContent>
    </Card>
  );
}

/**
 * thali-live: the settings card above the tabs Thali, Salt, Pepper and Tabrika, each of which sets the card's theme scope. Thali
 * is chosen at first, so the server's page and a page read with no script show the card in Thali's theme.
 */
export function ThaliLive({ label = 'Theme of the card' }: { label?: string }) {
  const [theme, setTheme] = useState<LiveTheme>('thali');
  return (
    <Tabs value={theme} onValueChange={(value) => isLiveTheme(value) && setTheme(value)}>
      <Stack gap={4} inset={4}>
        {LIVE_THEMES.map(({ value }) => (
          <TabsContent key={value} value={value} flush>
            <ThemeProvider theme={value}>
              <LiveCard />
            </ThemeProvider>
          </TabsContent>
        ))}
        <TabsList label={label}>
          {LIVE_THEMES.map(({ value, label: name }) => (
            <TabsTrigger key={value} value={value}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Stack>
    </Tabs>
  );
}

/** One card of a row, under the words that name its scope; the words stay in the page's own scope, so they read on its ground. */
function Labelled({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Stack gap={2}>
      <Text size="caption" tone="muted">
        {name}
      </Text>
      {children}
    </Stack>
  );
}

/** thali-tokens: the same card in the four themes, two by two at every width, set in from the edge of the box it is shown in. */
export function ThaliTokens() {
  return (
    <Stack inset={3}>
      <Grid cols={2} min="fact" gap={3}>
        {LIVE_THEMES.map(({ value, label }) => (
          <Labelled key={value} name={label}>
            <ThemeProvider theme={value}>
              <LiveCard />
            </ThemeProvider>
          </Labelled>
        ))}
      </Grid>
    </Stack>
  );
}

/** thali-modes: the same card in light and in dark, side by side, in the theme of the page around it. */
export function ThaliModes() {
  return (
    <Stack inset={3}>
      <Grid cols={2} min="fact" gap={3}>
        <Labelled name="Light">
          <ThemeProvider mode="light">
            <LiveCard />
          </ThemeProvider>
        </Labelled>
        <Labelled name="Dark">
          <ThemeProvider mode="dark">
            <LiveCard />
          </ThemeProvider>
        </Labelled>
      </Grid>
    </Stack>
  );
}
