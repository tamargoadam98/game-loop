import { useEffect, useState, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Mousewheel, Keyboard } from 'swiper/modules';
import 'swiper/css';
import { useGames } from '../hooks/useGames';
import { useInteractions } from '../hooks/useInteractions';
import { useDwellTracker } from '../hooks/useDwellTracker';
import { GamePanel } from '../components/GamePanel';
import './FeedPage.css';

export function FeedPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const { data, fetchNextPage, hasNextPage, isFetching, isError } = useGames();
  const { impression } = useInteractions();

  const { startTracking, stopTracking } = useDwellTracker(
    useCallback((payload) => impression.mutate(payload), [impression])
  );

  const games = data?.pages.flat() ?? [];

  const handleSlideChange = useCallback(
    (swiper) => {
      stopTracking();
      setActiveIndex(swiper.activeIndex);
    },
    [stopTracking]
  );

  useEffect(() => {
    if (games[activeIndex]) {
      startTracking(games[activeIndex]._id);
    }
  }, [activeIndex, games, startTracking]);

  useEffect(() => {
    if (!isFetching && hasNextPage && activeIndex >= games.length - 3) {
      fetchNextPage();
    }
  }, [activeIndex, games.length, fetchNextPage, hasNextPage, isFetching]);

  if (isError) return <div className="feed__error">Failed to load games.</div>;
  if (games.length === 0 && isFetching) return <div className="feed__loading">Loading...</div>;
  if (games.length === 0) return <div className="feed__empty">No games yet.</div>;

  return (
    <div className="feed">
      <Swiper
        modules={[Mousewheel, Keyboard]}
        direction="vertical"
        slidesPerView={1}
        speed={300}
        mousewheel={{ thresholdDelta: 20, thresholdTime: 500, forceToAxis: true }}
        keyboard={{ enabled: true, onlyInViewport: false }}
        onSlideChange={handleSlideChange}
        style={{ height: '100vh' }}
      >
        {games.map((game, index) => (
          <SwiperSlide key={`${game._id}-${index}`}>
            <GamePanel
              game={game}
              isActive={Math.abs(index - activeIndex) <= 1}
            />
          </SwiperSlide>
        ))}
        {isFetching && (
          <SwiperSlide>
            <div className="feed__loading">Loading more...</div>
          </SwiperSlide>
        )}
      </Swiper>
    </div>
  );
}
