import { Link, NavLink } from 'react-router';
import { NAV_ITEMS } from './navItems.js';
import DemoUserSwitcher from './DemoUserSwitcher.jsx';
import NotificationBell from './NotificationBell.jsx';

// StravLite's own mark: a route line.
function Logo() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#fc5200" />
        <path
          d="M7 23c4-1 3-9 8-9s4 5 10-5"
          fill="none"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span>
        Strav<span className="text-action">Lite</span>
      </span>
    </Link>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 md:gap-8">
        <Logo />
        <nav aria-label="Main" className="hidden h-full gap-1 md:flex">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex items-center border-b-3 px-3 text-sm font-semibold ${
                  isActive
                    ? 'border-brand text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <NotificationBell />
          <DemoUserSwitcher />
        </div>
      </div>
    </header>
  );
}
