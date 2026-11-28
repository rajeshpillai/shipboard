import { Title } from '@solidjs/meta';
import type { RouteDefinition } from '@solidjs/router';
import { httpStatus } from '@solidjs/web';

// httpStatus() sets the response status during server rendering; it runs in
// preload so the 404 is set before the page starts streaming.
export const route = {
  preload: () => httpStatus(404),
} satisfies RouteDefinition;

export default function NotFound() {
  return (
    <main class="page narrow">
      <Title>Not found - Shipboard</Title>
      <h1>Page not found</h1>
      <p>
        <a href="/workspaces">Back to your workspaces</a>
      </p>
    </main>
  );
}
