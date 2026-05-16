import { Link, useNavigate } from 'react-router-dom';
import { useUser } from '@clerk/react';
import './Navbar.css';

export function Navbar() {
  const { user } = useUser();
  const navigate = useNavigate();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar__logo">loop</Link>
      <button className="navbar__profile" onClick={() => navigate('/profile')}>
        {user?.imageUrl
          ? <img src={user.imageUrl} alt="profile" width={30} height={30} style={{ objectFit: 'cover' }} />
          : user?.firstName?.[0] ?? '?'
        }
      </button>
    </nav>
  );
}
