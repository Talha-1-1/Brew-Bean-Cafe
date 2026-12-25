import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span>Brew &amp; Bean</span>
          <span className="brand-sub">Community Board</span>
        </Link>

        <nav className="nav-links">
          <Link to="/" className="nav-link">
            Feed
          </Link>

          {isAuthenticated ? (
            <>
              <span className="nav-user">
                {user.name}
                <span className={`badge ${user.role === 'staff' ? 'badge-staff' : ''}`}>
                  {user.role}
                </span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
