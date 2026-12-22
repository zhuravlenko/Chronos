import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import FormField from '../components/ui/FormField.jsx';
import { passwordReset, resetStatus } from '../features/authSlice';
import { validateEmail } from '../utils/validation';

function ForgotPasswordPage() {
  const dispatch = useDispatch();
  const {
    status, error, errors, message,
  } = useSelector((state) => state.auth);

  const [email, setEmail] = useState('');
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    dispatch(resetStatus());
  }, [dispatch]);

  function handleSubmit(e) {
    e.preventDefault();

    const checkErrors = validateEmail({ email });
    setFormErrors(checkErrors);
    if (Object.keys(checkErrors).length) {
      return;
    }

    dispatch(passwordReset(email));
  }

  return (
    <AuthLayout title="> Forgot password">
      <p className="card-text">Enter your email and we will send you a link to set a new password.</p>
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@mail.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFormErrors({});
          }}
          error={formErrors.email || errors.email}
        />

        {error && <p className="form-error form-message">! {error}</p>}
        {message && <p className="form-success form-message">{message}</p>}

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Sending...' : '> Send link'}
          </button>
        </div>
      </form>

      <div className="auth-links">
        <p>Remembered it? <Link to="/login">Log in</Link></p>
      </div>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
