
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { landingFor } from '../../config/roles';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from './AuthLayout';

export default function Login() {
  const { initialized, authenticated, currentUser, login } = useAuth();
  const [error, setError] = useState('');
  const redirectStarted = useRef(false);

  useEffect(() => {
    if (!initialized || authenticated || redirectStarted.current) return;

    redirectStarted.current = true;

    login().catch((err) => {
      console.error('Login redirect failed:', err);
      setError('Unable to connect to IntelliStock authentication.');
      redirectStarted.current = false;
    });
  }, [initialized, authenticated, login]);

  if (authenticated && currentUser?.role) {
    return <Navigate to={landingFor(currentUser.role)} replace />;
  }

  if (error) {
    return (
      <AuthLayout>
        <h1 className="text-[27px] font-extrabold">
          Authentication unavailable
        </h1>
        <p className="mt-3 text-sm text-red-600">{error}</p>
        <button
          className="mt-5 text-sm text-[#1677ff]"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </AuthLayout>
    );
  }

  return null;
}
