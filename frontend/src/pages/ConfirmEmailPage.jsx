import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout.jsx';
import { confirmEmail } from '../features/authSlice';

function ConfirmEmailPage() {
  const { token } = useParams();
  const dispatch = useDispatch();
  const { status, message, error } = useSelector((state) => state.auth);
  const sent = useRef(false); // StrictMode runs effects twice in dev

  useEffect(() => {
    if (sent.current) {
      return;
    }
    sent.current = true;
    dispatch(confirmEmail(token));
  }, [token, dispatch]);

  return (
    <AuthLayout title="> Email confirmation">
      <div className="status-card">
        {(status === 'loading' || status === 'idle') && <p>Checking your link<span className="cursor" /></p>}

        {status === 'succeed' && (
          <>
            <p className="status-icon">[ ✓ ]</p>
            <p>{message}</p>
            <Link to="/login" className="btn-primary">&gt; Log in</Link>
          </>
        )}

        {status === 'failed' && (
          <>
            <p className="status-icon">[ ! ]</p>
            <p className="form-error">{error}</p>
            <p>Log in with your email, and we will offer to send a new link.</p>
            <Link to="/login" className="btn-primary">&gt; Log in</Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

export default ConfirmEmailPage;
