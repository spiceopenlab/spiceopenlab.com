import { Badge } from '@spiceopenlab/ui/badge';
import { Button } from '@spiceopenlab/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@spiceopenlab/ui/card';
import { Grid } from '@spiceopenlab/ui/grid';
import { Meter } from '@spiceopenlab/ui/meter';
import { Row } from '@spiceopenlab/ui/row';
import { Section } from '@spiceopenlab/ui/section';
import { Stat } from '@spiceopenlab/ui/stat';
import { Tag } from '@spiceopenlab/ui/tag';
import type { ReactNode } from 'react';
import { THEME_NOTE } from '../app/theme';

/** One part of the kit, drawn by the kit itself, in a card titled as a specimen. */
function Specimen({ part, about, children }: { part: string; about: string; children: ReactNode }) {
  return (
    <Card as="li">
      <CardHeader>
        <CardTitle>{part}</CardTitle>
        <CardDescription>{`Specimen: ${about}`}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

/** A few of the kit's own parts, in the page's own mode, with the line that says which theme they wear. */
export function KitSpecimens() {
  return (
    <Section title="A look at the parts" headingLevel={2} description={THEME_NOTE}>
      <Grid as="ul" cols={3} min="field">
        <Specimen part="Button" about="one primary action, the others quieter.">
          <Row gap={2} wrap>
            <Button variant="primary">Publish</Button>
            <Button variant="secondary">Save draft</Button>
            <Button variant="ghost">Cancel</Button>
          </Row>
        </Specimen>
        <Specimen part="Tag" about="a state in words and a shape, never colour alone.">
          <Row gap={2} wrap>
            <Tag tone="success" icon="check">
              Merged
            </Tag>
            <Tag tone="warning" icon="clock">
              Waiting
            </Tag>
            <Tag tone="info">Draft</Tag>
          </Row>
        </Specimen>
        <Specimen part="Badge" about="a short static mark beside a name.">
          <Row gap={2} wrap>
            <Badge tone="info">New</Badge>
            <Badge tone="success">Live</Badge>
            <Badge tone="neutral">Beta</Badge>
          </Row>
        </Specimen>
        <Specimen part="Stat" about="one figure and what it counts.">
          <Stat label="Open tasks" value="12" variant="quiet" />
        </Specimen>
        <Specimen part="Meter" about="how far along a measure is.">
          <Meter label="Storage used" value={64} max={100} showValue />
        </Specimen>
      </Grid>
    </Section>
  );
}
