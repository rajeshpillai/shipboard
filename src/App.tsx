import { Title } from '@solidjs/meta';
import { Errored, Loading, Show, createMemo } from 'solid-js';
import { env } from 'virtual:solid-env/client';
import { getMe, logout } from './lib/auth';
import { useIsRouting } from '@solidjs/router';
import { Router } from './router';
import './App.css';

// The whole app: the router picks the page from the address, every page
// gets the same top bar, and <Errored> catches a page that fails.
export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <Title>{env.VITE_APP_NAME}</Title>
          <TopBar />
          <Errored
            fallback={(err, reset) => (
              <main class="page narrow">
                <h1>Something went wrong</h1>
                <p class="error">{err() instanceof Error ? (err() as Error).message : String(err())}</p>
                <button type="button" onClick={reset}>Try again</button>
              </main>
            )}
          >
            <Loading fallback={<main class="page"><p class="muted">Loading…</p></main>}>
              {props.children}
            </Loading>
          </Errored>
        </>
      )}
    </Router>
  );
}

function TopBar() {
  const me = createMemo(() => getMe());
  // True while the next page and its data load: a thin bar shows the wait.
  const isRouting = useIsRouting();
  return (
    <header class="topbar">
      <div class={{ 'route-progress': true, active: isRouting() }} aria-hidden="true" />
      <a class="brand" href="/">
        <span class="brand-mark" aria-hidden="true">▦</span> Shipboard
      </a>
      <Loading>
        <Show
          when={me()}
          fallback={
            <nav class="topbar-links">
              <a href="/login">Log in</a>
              <a class="button" href="/signup">Sign up</a>
            </nav>
          }
        >
          {(user) => (
            <nav class="topbar-links">
              <a href="/workspaces">Workspaces</a>
              <span class="muted">{user().name}</span>
              <form action={logout} method="post">
                <button class="link" type="submit">Log out</button>
              </form>
            </nav>
          )}
        </Show>
      </Loading>
    </header>
  );
}
