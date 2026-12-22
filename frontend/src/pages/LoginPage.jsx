import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import FormField from '../components/ui/FormField.jsx';
import { loginUser, resendConfirm, resetStatus, fetchMe } from '../features/authSlice';
import { validateLogin } from '../utils/validation';

function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    status, error, errors, message, notConfirmed,
  } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ email: '', password: '' });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormErrors({ ...formErrors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const checkErrors = validateLogin(form);
    setFormErrors(checkErrors);
    if (Object.keys(checkErrors).length) return;

    const result = await dispatch(loginUser(form));
    
    if (loginUser.fulfilled.match(result)) {
      await dispatch(fetchMe());
      navigate(location.state?.from || '/', { replace: true });
    }
  }

  return (
    <AuthLayout title="> Log in">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@mail.com"
          value={form.email}
          onChange={handleChange}
          error={formErrors.email || errors.email}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={handleChange}
          error={formErrors.password || errors.password}
        />

        {error && <p className="form-error form-message">! {error}</p>}
        {notConfirmed && (
          <button type="button" className="link-btn" onClick={() => dispatch(resendConfirm(form.email))}>
            Send confirmation link again
          </button>
        )}
        {message && <p className="form-success form-message">{message}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Logging in...' : '> Log in'}
          </button>
        </div>
      </form>

      <div className="auth-links">
        <p>No account? <Link to="/register">Register</Link></p>
        <p><Link to="/forgot-password">Forgot password?</Link></p>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;
