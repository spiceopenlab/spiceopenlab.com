import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectPage } from '../../components/project-page';
import { LAB } from '../../content/lab';
import { PROJECTS, projectBySlug, projectHref } from '../../content/projects';

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ project: project.slug }));
}

type Params = { params: Promise<{ project: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const project = projectBySlug((await params).project);
  if (!project) return {};
  const title = `${project.name} · ${LAB.name}`;
  return {
    title: project.name,
    description: project.summary,
    alternates: { canonical: projectHref(project) },
    openGraph: {
      siteName: LAB.name,
      title,
      description: project.summary,
      type: 'website',
      url: projectHref(project),
    },
    twitter: { card: 'summary', title, description: project.summary },
  };
}

export default async function ProjectRoute({ params }: Params) {
  const project = projectBySlug((await params).project);
  if (!project) notFound();
  return <ProjectPage project={project} />;
}
