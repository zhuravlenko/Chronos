import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Logo from './Logo.jsx';
import useTheme from '../../hooks/useTheme';

// "Wed, Oct 21, 2026" like on the design
function formatToday() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function Header() {
  const { user } = useSelector((state) => state.auth);
  const [theme, toggleTheme] = useTheme();

  return (
    <header className="header">
      <Link to="/" className="header-brand">
        <Logo />
        <div>
          <h1 className="header-title">Chronos</h1>
          <p className="header-slogan">Plan your life</p>
        </div>
      </Link>

      <div className="header-right">
        {user && (
          <Link to="/profile?edit=true" className="header-user">
            <div className="user-avatar header-avatar">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="avatar" className="header-avatar-img" />
              ) : (
                <span>{user.name?.[0]?.toUpperCase() || '?'}</span>
              )}
            </div>
            <span className="user-name header-user-name">{user.name}</span>
          </Link>
        )}
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
        >
          {theme === 'dark' ? '[ light ]' : '[ dark ]'}
        </button>
        <p className="header-date">
          {formatToday()} <span className="cursor" />
        </p>
      </div>
    </header>
  );
}

export default Header;
