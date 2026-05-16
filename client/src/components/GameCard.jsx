import './GameCard.css';

export function GameCard({ game }) {
  return (
    <div className="game-card">
      <div className="game-card__thumb">
        {game.thumbnail_url
          ? <img src={game.thumbnail_url} alt={game.title} />
          : <span>no preview</span>
        }
      </div>
      <div className="game-card__body">
        <div className="game-card__title">{game.title}</div>
        {game.developer_name && (
          <div className="game-card__dev">{game.developer_name}</div>
        )}
      </div>
    </div>
  );
}
