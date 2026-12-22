import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import FormField from '../components/ui/FormField.jsx';
import { confirmPasswordReset, resetStatus } from '../features/authSlice';
import { validateNewPassword } from '../utils/validation';

function ResetPasswordPage() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const { status, error, errors } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ new_password: '', password_confirm: '' });
  const [formErrors, setFormErrors] = useState({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormErrors({ ...formErrors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const checkErrors = validateNewPassword(form);
    setFormErrors(checkErrors);
    if (Object.keys(checkErrors).length) {
      return;
    }

    const result = await dispatch(confirmPasswordReset({
      token,
      newPassword: form.new_password,
      passwordConfirm: form.password_confirm,
    }));
    if (confirmPasswordReset.fulfilled.match(result)) {
      setDone(true);
    }
  }

  if (done) {
    return (
      <AuthLayout title="> New password">
        <div className="status-card">
          <p className="status-icon">[ ✓ ]</p>
          <p>Password updated. Now you can log in with the new one.</p>
          <Link to="/login" className="btn-primary">&gt; Log in</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="> New password">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="new_password"
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="8+ characters, letters and digits"
          value={form.new_password}
          onChange={handleChange}
          error={formErrors.new_password || errors.new_password}
        />
        <FormField
          id="password_confirm"
          label="Repeat password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.password_confirm}
          onChange={handleChange}
          error={formErrors.password_confirm || errors.password_confirm}
        />

        {error && (
          <p className="form-error form-message">
            ! {error} <Link to="/forgot-password">Request a new link</Link>
          </p>
        )}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Saving...' : '> Save password'}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}

export default ResetPasswordPage;
