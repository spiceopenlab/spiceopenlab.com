import { AiLabel } from '@spiceopenlab/ui/ai-label';
import { Card, CardContent } from '@spiceopenlab/ui/card';
import { Conversation } from '@spiceopenlab/ui/conversation';
import { Message } from '@spiceopenlab/ui/message';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import { ToolCall } from '@spiceopenlab/ui/tool-call';
import type { Project } from '../content/project';
import { LAB } from '../content/lab';
import { PROJECTS } from '../content/projects';

/**
 * An example agent session, drawn with the kit's AI parts: a person's ask, then the agent's answer, marked as an example by its
 * AiLabel, with its tool calls. With no project, the index's session uses the three tools in turn; with one, a project page's
 * session shows that project's call alone, open on what it was given and what it gave back.
 */
export function AgentSession({ project }: { project?: Project }) {
  const session = LAB.session;
  const calls = project
    ? [project.agentCall]
    : session.order.map((slug) => PROJECTS.find((entry) => entry.slug === slug)).flatMap((entry) => (entry ? [entry.agentCall] : []));
  return (
    <Card inset="compact">
      <CardContent>
        <Conversation label={session.label}>
          <Message from="user" author={session.you}>
            {project ? project.agentCall.ask : session.ask}
          </Message>
          <Message
            from="assistant"
            author={session.agent}
            marker={<AiLabel title={session.note.title} label={session.note.label} explanation={session.note.body} portal={false} />}
          >
            <Stack gap={3}>
              <Text>{session.opening}</Text>
              {calls.map((call) => (
                <ToolCall
                  key={call.name}
                  name={call.name}
                  status="done"
                  input={call.input}
                  output={call.output}
                  defaultOpen={Boolean(project)}
                />
              ))}
              {!project && <Text>{session.closing}</Text>}
            </Stack>
          </Message>
        </Conversation>
      </CardContent>
    </Card>
  );
}
