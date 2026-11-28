import { useSubmissions, type FormAction } from '@solidjs/router';
import { createOptimistic } from 'solid-js';

/**
 * True from the moment a form is submitted until its result is on screen.
 * It's an optimistic value: we set it to true when the form submits, and
 * Solid puts it back to false by itself when the action finishes.
 */
export function useBusy<A extends any[]>(
  action: FormAction<A, any>,
  /** Only count submissions whose first argument passes (e.g. this column's id). */
  mine: (first: NoInfer<A>[0]) => boolean = () => true,
) {
  const [busy, setBusy] = createOptimistic(false);
  action.onSubmit((...args) => mine(args[0]) && setBusy(true));
  return busy;
}

/**
 * Empty an input once the router has read the form. (Not in the form's own
 * onSubmit: that runs BEFORE the router collects the form data.)
 */
export function useClearOnSubmit<A extends any[]>(
  action: FormAction<A, any>,
  input: () => HTMLInputElement | HTMLTextAreaElement | undefined,
  mine: (first: NoInfer<A>[0]) => boolean = () => true,
) {
  action.onSubmit((...args) => {
    const el = input();
    if (el && mine(args[0])) el.value = '';
  });
}

/** The error message from this form's latest submission, if any. */
export function useFormError<A extends any[]>(
  action: FormAction<A, any>,
  /** Only count submissions whose first argument passes (e.g. this column's id). */
  mine: (first: NoInfer<A>[0]) => boolean = () => true,
) {
  const submissions = useSubmissions(action, (input) => mine(input[0]));
  // A new try clears the old message.
  action.onSubmit(() => submissions.forEach((s) => s.clear()));
  return () => {
    const last = submissions.at(-1);
    if (!last) return undefined;
    if (last.error) return last.error instanceof Error ? last.error.message : String(last.error);
    const result = last.result as { error?: string } | undefined;
    return result?.error;
  };
}
