# spiceopenlab.com

The source of [www.spiceopenlab.com](https://www.spiceopenlab.com), the home of SPICE Open Lab's open-source projects: Pepper,
Tabrika and the design system. Each project has its own page, which says what it is, who it is for, how it works and what to do
next; a project shows "Coming soon" until its own code is open.

The site is a static Next.js export, drawn with the design kit alone (`@spiceopenlab/ui` and `@spiceopenlab/tokens`): no stylesheet,
style or class name of its own. One build serves one host: `www` (the lab's own site) and one for each tool (`pepper`, `tabrika` and
`thali`, each on its own subdomain), chosen by the `SITE` value.

## The theme

The live site wears SPICE's own theme, Piment, which is not open source. This copy builds in the kit's open theme, Salt, so it
installs and builds from a clean clone with public packages alone. The theme sits in one file, `app/theme.tsx`; every other file is
the same as the live site's.

## Run it

You need Node 24 and pnpm 10 (`corepack enable` picks the version `package.json` names).

```sh
(cd vendor/spice-design && sha512sum -c SHA512SUMS)   # the kit's tarballs, checked against its release
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev                                             # http://localhost:3000
pnpm test                                            # the unit tests
pnpm build                                           # the four static sites, in sites/www, sites/pepper, sites/tabrika and sites/thali
node scripts/build-sites.mjs pepper                  # one host alone, in sites/pepper
SITE=pepper pnpm dev                                 # one host in development (unset, www)
pnpm test:build                                      # the tests of the built sites
```

`pnpm lint` runs the kit check: the site draws with the kit's parts and tokens alone.

## Contributing

This repository is a copy, published on each change to the site. Issues and pull requests are welcome: a change that is taken is
carried over by hand and comes back here with the next update.

## Licence

Apache License 2.0; see `LICENSE`. The design kit's packages in `vendor/spice-design/` carry their own `LICENSE` and `NOTICE`.
