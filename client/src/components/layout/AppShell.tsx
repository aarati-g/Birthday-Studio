import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Gift, LogOut, Menu, Plus, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import styles from './AppShell.module.css';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
              <Gift size={18} />
            </span>
            <span className={styles.brandName}>Birthday Studio</span>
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
                    <span>{user?.name}</span>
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
          <span>Birthday Studio — Crafted with warmth & confetti</span>
          <span>Private links for the people you love</span>
        </div>
      </footer>
    </div>
  );
}
