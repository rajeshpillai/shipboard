// One set of rules for form input, used by the server (which must check)
// and by the page (which checks early so people see mistakes sooner).
import * as v from 'valibot';
import { markSafeError } from '@solidjs/web';
import { TEMPLATES, type TemplateId } from './templates';

const name = (max: number) =>
  v.pipe(v.string(), v.trim(), v.minLength(1, 'Please fill this in.'), v.maxLength(max, `At most ${max} characters.`));

export const Signup = v.object({
  name: name(60),
  email: v.pipe(v.string(), v.trim(), v.toLowerCase(), v.email('That email looks wrong.')),
  password: v.pipe(v.string(), v.minLength(10, 'Use at least 10 characters.'), v.maxLength(200)),
});

export const Login = v.object({
  email: v.pipe(v.string(), v.trim(), v.toLowerCase(), v.email('That email looks wrong.')),
  password: v.pipe(v.string(), v.minLength(1, 'Please enter your password.')),
});

export const WorkspaceName = name(60);
export const BoardName = name(60);
export const ColumnName = name(30);
export const CardTitle = name(200);
export const LabelName = name(24);
export const CommentBody = name(2000);
export const Description = v.pipe(v.string(), v.maxLength(5000));

export const Color = v.pipe(v.string(), v.regex(/^#[0-9A-Fa-f]{6}$/, 'Pick a colour.'));
export const DueDate = v.union([
  v.literal(''),
  v.pipe(v.string(), v.isoDate('Use a real date.')),
]);
export const WipLimit = v.union([
  v.literal(''),
  v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(1, 'At least 1.'), v.maxValue(99)),
]);
export const Template = v.picklist(Object.keys(TEMPLATES) as TemplateId[]);
export const Role = v.picklist(['owner', 'member', 'viewer']);
export const InviteRole = v.picklist(['member', 'viewer']);

/** Parse or throw one readable message (the first problem found). */
export function check<S extends v.GenericSchema>(schema: S, input: unknown): v.InferOutput<S> {
  const result = v.safeParse(schema, input);
  // markSafeError: this message is meant for the user, so production
  // builds may send it to the browser instead of a generic error.
  if (!result.success) throw markSafeError(new Error(result.issues[0].message));
  return result.output;
}

/** A form field as a string ('' when missing). */
export function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}
