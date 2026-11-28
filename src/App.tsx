import { Title } from '@solidjs/meta';
import { Errored } from 'solid-js';
import { env } from 'virtual:solid-env/client';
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
          <header class="topbar">
            <a class="brand" href="/">
              <span class="brand-mark" aria-hidden="true">▦</span> Shipboard
            </a>
          </header>
          <Errored
            fallback={(err, reset) => (
              <main class="page narrow">
                <h1>Something went wrong</h1>
                <p class="error">{err() instanceof Error ? (err() as Error).message : String(err())}</p>
                <button type="button" onClick={reset}>Try again</button>
              </main>
            )}
          >
            {props.children}
          </Errored>
        </>
      )}
    </Router>
  );
}
