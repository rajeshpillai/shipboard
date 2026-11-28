import { Title } from '@solidjs/meta';
import AuthForm from '../components/AuthForm';
import { signup } from '../lib/auth';
import { useBusy, useFormError } from '../components/forms';

export default function Signup() {
  const busy = useBusy(signup);
  const error = useFormError(signup);
  return (
    <AuthForm
      title="Create your account"
      action={signup}
      busy={busy()}
      error={error()}
      submit="Sign up"
      footer={<>Already have one? <a href="/login">Log in</a></>}
    >
      <Title>Sign up - Shipboard</Title>
      <label>
        Your name
        <input name="name" autocomplete="name" required maxlength={60} />
      </label>
      <label>
        Email
        <input name="email" type="email" autocomplete="email" required />
      </label>
      <label>
        Password <span class="muted">(at least 10 characters)</span>
        <input name="password" type="password" autocomplete="new-password" required minlength={10} />
      </label>
    </AuthForm>
  );
}
