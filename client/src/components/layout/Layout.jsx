import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Layout.css';

const NAV_ITEMS = [
  { to: '/dashboard',   icon: '📊', label: 'Dashboard'    },
  { to: '/debate',      icon: '⚔️', label: 'Debate Arena'  },
  { to: '/interview',   icon: '💼', label: 'Mock Interview' },
  { to: '/quiz',        icon: '🧠', label: 'Smart Quiz'    },
  { to: '/flashcards',  icon: '🃏', label: 'Flashcards'    },
  { to: '/notes',       icon: '📝', label: 'Smart Notes'   },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className={`layout ${collapsed ? 'collapsed' : ''}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand" onClick={() => setCollapsed(!collapsed)}>
            <div className="brand-icon">
              <svg viewBox="0 0 40 40" fill="none">
                <polygon points="20,3 37,12 37,28 20,37 3,28 3,12" fill="none" stroke="#a78bfa" strokeWidth="1.5"/>
                <polygon points="20,10 30,16 30,24 20,30 10,24 10,16" fill="none" stroke="#7c3aed" strokeWidth="1"/>
                <circle cx="20" cy="20" r="4" fill="#a78bfa"/>
                <line x1="20" y1="3" x2="20" y2="10" stroke="#a78bfa" strokeWidth="1"/>
                <line x1="37" y1="12" x2="30" y2="16" stroke="#a78bfa" strokeWidth="1"/>
                <line x1="3" y1="12" x2="10" y2="16" stroke="#a78bfa" strokeWidth="1"/>
              </svg>
            </div>
            {!collapsed && <span className="brand-name">AethelForge</span>}
          </div>

          <nav className="nav">
            {NAV_ITEMS.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                {!collapsed && <span className="nav-label">{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <div className="user-chip">
            <div className="avatar" style={{ background: user?.avatarColor || '#534AB7' }}>
              {initials}
            </div>
            {!collapsed && (
              <div className="user-info">
                <span className="user-name">{user?.name}</span>
                <button className="logout-btn" onClick={handleLogout}>Sign out</button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}