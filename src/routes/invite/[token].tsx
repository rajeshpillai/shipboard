import { Title } from '@solidjs/meta';
import type { RouteDefinition, RouteProps } from '@solidjs/router';
import { Show, createMemo } from 'solid-js';
import { useFormError } from '../../components/forms';
import { getMe } from '../../lib/auth';
import { acceptInvite, getInvite } from '../../lib/workspaces';

export const route = {
  preload: ({ params }) => {
    void getInvite(params.token!);
    void getMe();
  },
} satisfies RouteDefinition;

export default function Invite(props: RouteProps<'/invite/:token'>) {
  const invite = createMemo(() => getInvite(props.params.token!));
  const me = createMemo(() => getMe());
  const error = useFormError(acceptInvite);
  const here = () => `/invite/${props.params.token}`;

  return (
    <main class="page narrow">
      <Title>Invitation - Shipboard</Title>
      <Show
        when={invite()}
        fallback={
          <>
            <h1>This invite doesn't work</h1>
            <p>It has expired or was already used. Ask for a new link.</p>
          </>
        }
      >
        {(inv) => (
          <>
            <h1>Join {inv().workspaceName}</h1>
            <p>You're invited as a <strong>{inv().role}</strong>.</p>
            <Show
              when={me()}
              fallback={
                <p class="actions">
                  <a class="button" href={`/signup?next=${encodeURIComponent(here())}`}>Create an account to join</a>
                  <a href={`/login?next=${encodeURIComponent(here())}`}>Log in</a>
                </p>
              }
            >
              <form action={acceptInvite.with(props.params.token!)} method="post">
                <button type="submit">Join as {me()!.name}</button>
              </form>
            </Show>
            <Show when={error()}>
              <p class="error" role="alert">{error()}</p>
            </Show>
          </>
        )}
      </Show>
    </main>
  );
}
