import { Title } from '@solidjs/meta';
import { Show, createMemo } from 'solid-js';
import { getMe } from '../lib/auth';

export default function Home() {
  const me = createMemo(() => getMe());
  return (
    <main class="page hero">
      <Title>Shipboard: plan work with your team</Title>
      <h1>Plan work with your team.</h1>
      <p class="lead">
        Boards with the stages <em>your</em> project needs, cards everyone can see move live,
        and roles so the right people can change things.
      </p>
      <Show
        when={me()}
        fallback={
          <p class="actions">
            <a class="button" href="/signup">Create an account</a>
            <a href="/login">I already have one</a>
          </p>
        }
      >
        <p class="actions">
          <a class="button" href="/workspaces">Open your workspaces</a>
        </p>
      </Show>
    </main>
  );
}
