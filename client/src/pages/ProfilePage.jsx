import { useUser, useClerk } from '@clerk/react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/axios';
import { GameCard } from '../components/GameCard';
import './ProfilePage.css';

function useLikedGames() {
  return useQuery({
    queryKey: ['likedGames'],
    queryFn: () =>
      api
        .get('/api/interactions/liked-games')
        .then((res) => res.data.data),
  });
}

export function ProfilePage() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const { data: likedGames = [], isLoading } = useLikedGames();

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="profile">
      <div className="profile__header">
        <div className="profile__avatar">
          {user?.imageUrl
            ? <img src={user.imageUrl} alt="avatar" width={72} height={72} />
            : user?.firstName?.[0] ?? '?'
          }
        </div>
        <div className="profile__info">
          <div className="profile__name">
            {user?.fullName || user?.emailAddresses?.[0]?.emailAddress}
          </div>
          {memberSince && <div className="profile__since">Member since {memberSince}</div>}
        </div>
        <button className="profile__signout" onClick={handleSignOut}>Sign out</button>
      </div>

      <div className="profile__divider" />

      <div>
        <div className="profile__section-title">Liked Games</div>
        {isLoading ? (
          <div className="profile__empty">Loading...</div>
        ) : likedGames.length === 0 ? (
          <div className="profile__empty">No liked games yet. Start exploring!</div>
        ) : (
          <div className="profile__shelf">
            {likedGames.map((game) => (
              <GameCard key={game._id} game={game} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
