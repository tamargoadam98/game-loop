import { useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useInteractions } from '../hooks/useInteractions';
import './GamePanel.css';

export function GamePanel({ game, isActive, isLiked = false }) {
  const [engaged, setEngaged] = useState(false);
  const [localLiked, setLocalLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const liked = localLiked || isLiked;
  const { like, dislike } = useInteractions();

  useEffect(() => {
    if (!isActive) setEngaged(false);
  }, [isActive]);

  const handleEngage = useCallback(() => setEngaged(true), []);
  const handleDisengage = useCallback(() => setEngaged(false), []);

  // Escape when parent document has focus (before clicking into the game)
  useEffect(() => {
    if (!engaged) return;
    const onKeyDown = (e) => { if (e.key === 'Escape') setEngaged(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [engaged]);

  const handleLike = useCallback(() => {
    if (liked) return;
    setLocalLiked(true);
    setDisliked(false);
    setEngaged(false);
    like.mutate(game._id);
  }, [liked, like, game._id]);

  const handleDislike = useCallback(() => {
    if (disliked) return;
    setDisliked(true);
    setLocalLiked(false);
    setEngaged(false);
    dislike.mutate(game._id);
  }, [disliked, dislike, game._id]);

  return (
    <>
      <div className="game-panel">
        {isActive ? (
          <iframe
            className="game-panel__iframe"
            src={game.iframe_url}
            sandbox="allow-scripts allow-same-origin"
            title={game.title}
            allow="fullscreen"
          />
        ) : (
          <div className="game-panel__placeholder" />
        )}

        <div className="game-panel__scanline" />

        <div className="game-panel__overlay">
          <div className={`game-panel__meta ${!engaged ? 'visible' : ''}`}>
            <div className="game-panel__title">{game.title}</div>
            {game.developer_name && (
              <div className="game-panel__dev">{game.developer_name}</div>
            )}
            <div className="game-panel__tags">
              {game.genre_tags?.map((tag) => (
                <span key={tag} className="game-panel__tag">{tag}</span>
              ))}
            </div>
          </div>

          <div className={`game-panel__actions ${!engaged ? 'visible' : ''}`}>
            <button
              className={`game-panel__btn ${liked ? 'game-panel__btn--liked' : ''}`}
              onClick={handleLike}
              aria-label="Like"
            >
              👍
            </button>
            <button
              className={`game-panel__btn ${disliked ? 'game-panel__btn--disliked' : ''}`}
              onClick={handleDislike}
              aria-label="Dislike"
            >
              👎
            </button>
            {game.steam_url && (
              <a
                href={game.steam_url}
                target="_blank"
                rel="noreferrer"
                className="game-panel__btn"
                aria-label="View on Steam"
              >
                🔗
              </a>
            )}
          </div>
        </div>

        {!engaged && (
          <div className="game-panel__engage" onClick={handleEngage}>
            <span className="game-panel__engage-hint">click to play</span>
          </div>
        )}

        {engaged && (
          <div className="game-panel__tap-zone" onClick={handleDisengage} />
        )}
      </div>

      {engaged && createPortal(
        <button className="game-exit-btn" onClick={handleDisengage}>
          esc to exit
        </button>,
        document.body
      )}
    </>
  );
}
