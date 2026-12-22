import { useState, useEffect } from 'react';
import Logo from './Logo.jsx';

export default function SplashScreen() {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : `${prev}.`));
    }, 400);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="splash-screen">
      <div className="splash-content">
        <div className="splash-logo-wrapper">
          <Logo size={200} animated />
        </div>
        <h1 className="splash-title">Chronos</h1>
        <p className="splash-loading">Loading{dots}</p>
      </div>
    </div>
  );
}
