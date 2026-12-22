import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { fetchMe } from '../../features/authSlice';

function Loading() {
  return <p className="page-loading">Loading<span className="cursor" /></p>;
}

export function ProtectedRoute() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { token, user, status } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user && status !== 'loading') {
      dispatch(fetchMe());
    }
  }, [token, user, status, dispatch]);

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!user) {
    return <Loading />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const token = useSelector((state) => state.auth.token);

  if (token) {
    return <Navigate to="/profile" replace />;
  }
  return <Outlet />;
}
