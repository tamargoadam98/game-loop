import { useState, useCallback, useRef, useEffect } from 'react';
import { useInteractions } from '../hooks/useInteractions';
import './GamePanel.css';

export function GamePanel({ game, isActive }) {
  const [uiVisible, setUiVisible] = useState(false);
  const [liked, setLiked] = useState(false);
  const [disliked, setDisliked] = useState(false);
  const hideTimer = useRef(null);
  const { like, dislike } = useInteractions();

  const showUI = useCallback(() => {
    setUiVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, []);

  useEffect(() => {
    return () => clearTimeout(hideTimer.current);
  }, []);

  useEffect(() => {
    if (!isActive) setUiVisible(false);
  }, [isActive]);

  const handleLike = useCallback(() => {
    if (liked) return;
    setLiked(true);
    setDisliked(false);
    like.mutate(game._id);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, [liked, like, game._id]);

  const handleDislike = useCallback(() => {
    if (disliked) return;
    setDisliked(true);
    setLiked(false);
    dislike.mutate(game._id);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUiVisible(false), 3000);
  }, [disliked, dislike, game._id]);

  return (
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
        <div className={`game-panel__meta ${uiVisible ? 'visible' : ''}`}>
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

        <div className={`game-panel__actions ${uiVisible ? 'visible' : ''}`}>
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

      <div className="game-panel__tap-zone" onClick={showUI} />
    </div>
  );
}
