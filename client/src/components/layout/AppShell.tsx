import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Plus, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import styles from './AppShell.module.css';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  async function handleLogout() {
    await logout();
    setMobileMenuOpen(false);
    navigate('/login');
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className={styles.brand}
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className={styles.brandBadge} aria-hidden="true">
              <img
                src="/favicon.svg"
                alt=""
                width={36}
                height={36}
                className={styles.brandLogoImg}
              />
            </span>
            <span className={styles.brandName}>Surprise Studio</span>
          </Link>

          <button
            type="button"
            className={styles.menuToggle}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav
            className={`${styles.nav} ${mobileMenuOpen ? styles.navOpen : ''}`}
            aria-label="Primary navigation"
          >
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                  }
                >
                  My Surprises
                </NavLink>
                <NavLink
                  to="/surprises/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                  }
                >
                  <Plus size={16} />
                  <span>Create New</span>
                </NavLink>
                <div className={styles.userCluster}>
                  <span className={styles.userPill} title={user?.email}>
                    <Sparkles size={14} />
                    <span className={styles.userNameText}>{user?.name}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    icon={<LogOut size={15} />}
                  >
                    Log out
                  </Button>
                </div>
              </>
            ) : (
              <div className={styles.authLinks}>
                <Link
                  to="/login"
                  className={styles.navLink}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in
                </Link>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/signup');
                  }}
                >
                  Start Creating
                </Button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>Surprise Studio — Make Someone Feel Special. Anytime. Anywhere.</span>
          <span>Private keepsakes filled with memories, music &amp; moments that matter</span>
        </div>
      </footer>
    </div>
  );
}
