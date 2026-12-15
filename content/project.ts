// One project of SPICE Open Lab, as its card and its home page show it. A project is "coming-soon" until its repository is
// open: then, and only then, it names its repository, its licence and its install command. `checkProject` refuses anything
// else, so a private repository is never linked.

export type ProjectStatus = 'coming-soon' | 'open';

export const STATUSES: readonly ProjectStatus[] = ['coming-soon', 'open'];

/** A picture the site serves from `public/`. */
export type ProjectImage = { src: string; alt: string; width: number; height: number };

export type ProjectFeature = { title: string; body: string };

/**
 * What an agent asks of the project and the one tool call it makes, as the example session draws it (components/agent-session.tsx):
 * the person's ask, the tool's name as "<Tool>: <action>", what it was given and what it gave back.
 */
export type AgentCall = { ask: string; name: string; input: string; output: string };

type ProjectBase = {
  /** The page's path segment, equal to the content file's name. */
  slug: string;
  /** The display name, the same on the card, the menu, the footer, the not-found page and the title: 24 characters at most. */
  name: string;
  /** The card's words and the hero's lede: 90 characters at most. */
  oneLine: string;
  /** The page's description: 320 characters at most. */
  summary: string;
  /** Who it is for, in one sentence. */
  audience: string;
  /** What it does: three to six, each a short title and a sentence. */
  features: readonly ProjectFeature[];
  /** How it works, in short steps. */
  howItWorks: readonly string[];
  /** Who builds it. */
  builtBy: string;
  /** The project at work in the example agent session. */
  agentCall: AgentCall;
  /** The project's mark, a PNG under `public/projects/`; with none, the kit's Avatar draws the initials. */
  mark?: ProjectImage;
  /** A picture of the project at work. */
  preview?: ProjectImage;
};

export type ComingSoonProject = ProjectBase & {
  status: 'coming-soon';
  repository?: never;
  licence?: never;
  install?: never;
};

export type OpenProject = ProjectBase & {
  status: 'open';
  /** Under https://github.com/spiceopenlab/. */
  repository: string;
  /** An SPDX licence id. */
  licence: string;
  /** The command that installs it. */
  install: string;
};

export type Project = ComingSoonProject | OpenProject;

export const LIMITS = { name: 24, oneLine: 90, summary: 320, featuresMin: 3, featuresMax: 6, callName: 40, callOutput: 140 } as const;

/** A tool call's name: the tool, a colon, then what it does. */
export const CALL_NAME = /^[A-Z][A-Za-z ]*: [a-z].*$/;

/** Where an open project's code lives. */
export const REPOSITORY = /^https:\/\/github\.com\/spiceopenlab\/[A-Za-z0-9._-]+$/;

/** The SPDX ids of the open-source licences a project may carry. */
export const SPDX_LICENCES: ReadonlySet<string> = new Set([
  '0BSD',
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'ISC',
  'LGPL-3.0-only',
  'LGPL-3.0-or-later',
  'MIT',
  'MPL-2.0',
  'Unlicense',
]);

const MARK = /^\/projects\/[a-z0-9-]+\.png$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

function checkImage(value: unknown, what: string, say: (problem: string) => void, png: boolean) {
  if (value === undefined) return;
  if (!isRecord(value) || !isText(value.src) || typeof value.alt !== 'string') {
    say(`${what} needs a src and an alt`);
    return;
  }
  if (png && !MARK.test(value.src)) say(`${what} must be a PNG under /projects/, not "${value.src}"`);
  if (!Number.isInteger(value.width) || !Number.isInteger(value.height)) say(`${what} needs its width and height`);
}

/** Every problem with one content entry, each line naming its file; an empty list when it is sound. */
export function checkProject(entry: unknown, file: string): string[] {
  const problems: string[] = [];
  const say = (problem: string) => problems.push(`${file}: ${problem}`);
  if (!isRecord(entry)) return [`${file}: exports no project`];
  const slug = file.replace(/\.ts$/, '');
  if (entry.slug !== slug) say(`slug "${String(entry.slug)}" must equal the file's name, "${slug}"`);
  for (const key of ['name', 'oneLine', 'summary', 'audience', 'builtBy'] as const)
    if (!isText(entry[key])) say(`${key} must be words`);
  const text = (key: 'name' | 'oneLine' | 'summary') => (typeof entry[key] === 'string' ? entry[key] : '');
  if (text('name').length > LIMITS.name) say(`name is ${text('name').length} characters, at most ${LIMITS.name}`);
  if (text('oneLine').length > LIMITS.oneLine)
    say(`one line is ${text('oneLine').length} characters, at most ${LIMITS.oneLine}`);
  if (text('summary').length > LIMITS.summary)
    say(`summary is ${text('summary').length} characters, at most ${LIMITS.summary}`);
  const features = Array.isArray(entry.features) ? entry.features : [];
  if (features.length < LIMITS.featuresMin || features.length > LIMITS.featuresMax)
    say(`has ${features.length} features, ${LIMITS.featuresMin} to ${LIMITS.featuresMax} expected`);
  if (features.some((feature) => !isRecord(feature) || !isText(feature.title) || !isText(feature.body)))
    say('each feature needs a title and a body');
  if (!Array.isArray(entry.howItWorks) || entry.howItWorks.length === 0 || !entry.howItWorks.every(isText))
    say('how it works needs at least one step');
  const call = entry.agentCall;
  if (!isRecord(call) || !isText(call.ask) || !isText(call.name) || !isText(call.input) || !isText(call.output))
    say('agentCall needs an ask, a name, an input and an output');
  else {
    if (!CALL_NAME.test(call.name) || call.name.length > LIMITS.callName)
      say(`agentCall name "${call.name}" must read "<Tool>: <action>", at most ${LIMITS.callName} characters`);
    if (call.output.length > LIMITS.callOutput)
      say(`agentCall output is ${call.output.length} characters, at most ${LIMITS.callOutput}`);
  }
  checkImage(entry.mark, 'mark', say, true);
  checkImage(entry.preview, 'preview', say, false);
  if (entry.status === 'open') {
    if (typeof entry.repository !== 'string' || !REPOSITORY.test(entry.repository))
      say('an open project needs a repository under https://github.com/spiceopenlab/');
    if (typeof entry.licence !== 'string' || !SPDX_LICENCES.has(entry.licence))
      say(`licence "${String(entry.licence)}" is not an SPDX id of an open-source licence`);
    if (!isText(entry.install)) say('an open project needs an install command');
  } else if (entry.status === 'coming-soon') {
    for (const key of ['repository', 'licence', 'install'] as const)
      if (entry[key] !== undefined) say(`a coming-soon project must not set ${key} until its repository is open`);
  } else say(`status "${String(entry.status)}" must be one of ${STATUSES.join(', ')}`);
  return problems;
}

/** Every problem with a set of content files: each entry's own, and a slug used twice. */
export function checkProjects(entries: readonly { file: string; project: unknown }[]): string[] {
  const problems = entries.flatMap(({ file, project }) => checkProject(project, file));
  const seen = new Map<string, string>();
  for (const { file, project } of entries) {
    if (!isRecord(project) || typeof project.slug !== 'string') continue;
    const first = seen.get(project.slug);
    if (first) problems.push(`${file}: slug "${project.slug}" is already used by ${first}`);
    else seen.set(project.slug, file);
  }
  return problems;
}
