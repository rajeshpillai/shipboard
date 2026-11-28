import { useSearchParams, type FormAction } from '@solidjs/router';
import { Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { FormResult } from '../lib/auth';

/** The shared look of the log-in and sign-up forms. */
export default function AuthForm(props: {
  title: string;
  action: FormAction<[FormData], FormResult>;
  submit: string;
  busy: boolean;
  error: string | undefined;
  children: JSX.Element;
  footer: JSX.Element;
}) {
  const [search] = useSearchParams();

  return (
    <main class="page narrow">
      <h1>{props.title}</h1>
      <form class="stack" action={props.action} method="post">
        {/* Where to go after logging in (an invite link sends people back to itself). */}
        <input type="hidden" name="next" value={(search.next as string) ?? ''} />
        {props.children}
        <Show when={props.error}>
          <p class="error" role="alert">{props.error}</p>
        </Show>
        <button type="submit" disabled={props.busy}>
          {props.busy ? 'Just a moment…' : props.submit}
        </button>
      </form>
      <p class="muted">{props.footer}</p>
    </main>
  );
}
