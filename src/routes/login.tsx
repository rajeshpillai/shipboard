import { Title } from '@solidjs/meta';
import AuthForm from '../components/AuthForm';
import { login } from '../lib/auth';
import { useBusy, useFormError } from '../components/forms';

export default function Login() {
  const busy = useBusy(login);
  const error = useFormError(login);
  return (
    <AuthForm
      title="Log in"
      action={login}
      busy={busy()}
      error={error()}
      submit="Log in"
      footer={<>New here? <a href="/signup">Create an account</a></>}
    >
      <Title>Log in - Shipboard</Title>
      <label>
        Email
        <input name="email" type="email" autocomplete="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autocomplete="current-password" required />
      </label>
    </AuthForm>
  );
}
