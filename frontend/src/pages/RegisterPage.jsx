import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import FormField from '../components/ui/FormField.jsx';
import { registerUser, resendConfirm, resetStatus } from '../features/authSlice';
import { validateRegister } from '../utils/validation';

function guessRegion(regions) {
  const code = (navigator.language || '').split('-')[1];
  const found = regions.find((r) => r.code === code);
  return found ? found.code : 'UA';
}

function RegisterPage() {
  const dispatch = useDispatch();
  const {
    status, error, errors, message,
  } = useSelector((state) => state.auth);

  const [form, setForm] = useState({
    name: '',
    email: '',
    region: '',
    password: '',
    password_confirm: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [regions, setRegions] = useState([]);
  const [regionsError, setRegionsError] = useState('');
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    dispatch(resetStatus());

    axiosClient.get('/auth/regions')
      .then((response) => {
        setRegions(response.data.regions);
        setForm((prev) => ({ ...prev, region: prev.region || guessRegion(response.data.regions) }));
      })
      .catch(() => setRegionsError('Could not load regions, reload the page'));
  }, [dispatch]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormErrors({ ...formErrors, [e.target.name]: '' });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const checkErrors = validateRegister(form);
    setFormErrors(checkErrors);
    if (Object.keys(checkErrors).length) {
      return;
    }

    const result = await dispatch(registerUser(form));
    if (registerUser.fulfilled.match(result)) {
      setRegistered(true);
      dispatch(resetStatus());
    }
  }

  if (registered) {
    return (
      <AuthLayout title="> Check your inbox">
        <div className="status-card">
          <p className="status-icon">[ @ ]</p>
          <p>
            We sent a confirmation link to <b>{form.email}</b>.
            Open it to activate your account and your main calendar.
          </p>
          {message && <p className="form-success">{message}</p>}
          {error && <p className="form-error">{error}</p>}
          <div className="form-actions">
            <Link to="/login" className="btn-primary">&gt; Go to log in</Link>
            <button type="button" className="btn-secondary" onClick={() => dispatch(resendConfirm(form.email))}>
              Resend
            </button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="> Register">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="name"
          label="Name"
          autoComplete="name"
          placeholder="Your name"
          value={form.name}
          onChange={handleChange}
          error={formErrors.name || errors.name}
        />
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

        <div className="form-field">
          <label htmlFor="region">Region</label>
          <select
            id="region"
            name="region"
            value={form.region}
            onChange={handleChange}
            className={formErrors.region || errors.region ? 'input-invalid' : ''}
          >
            {!regions.length && <option value="">Loading...</option>}
            {regions.map((r) => (
              <option key={r.code} value={r.code}>{r.name}</option>
            ))}
          </select>
          <p className="form-hint">National holidays of this region will be shown in your calendar. You can change this later.</p>
          {(formErrors.region || errors.region || regionsError) && (
            <p className="form-error">! {formErrors.region || errors.region || regionsError}</p>
          )}
        </div>

        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="8+ characters"
          value={form.password}
          onChange={handleChange}
          error={formErrors.password || errors.password}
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

        {error && <p className="form-error form-message">! {error}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Creating...' : '> Create account'}
          </button>
        </div>
      </form>

      <div className="auth-links">
        <p>Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </AuthLayout>
  );
}

export default RegisterPage;
