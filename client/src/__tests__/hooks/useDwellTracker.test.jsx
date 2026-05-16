import { renderHook, act } from '@testing-library/react';
import { useDwellTracker } from '../../hooks/useDwellTracker';

describe('useDwellTracker', () => {
  let mockNow;

  beforeEach(() => {
    mockNow = vi.spyOn(Date, 'now');
  });

  afterEach(() => {
    mockNow.mockRestore();
  });

  it('does not call onImpression when dwell is under 2 seconds', () => {
    mockNow.mockReturnValueOnce(0).mockReturnValueOnce(1500);
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.startTracking('game-abc'));
    act(() => result.current.stopTracking());

    expect(onImpression).not.toHaveBeenCalled();
  });

  it('calls onImpression with game_id and dwell_time when dwell exceeds 2 seconds', () => {
    mockNow.mockReturnValueOnce(0).mockReturnValueOnce(3200);
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.startTracking('game-abc'));
    act(() => result.current.stopTracking());

    expect(onImpression).toHaveBeenCalledWith({ game_id: 'game-abc', dwell_time: 3200 });
  });

  it('does nothing if stopTracking is called before startTracking', () => {
    const onImpression = vi.fn();
    const { result } = renderHook(() => useDwellTracker(onImpression));

    act(() => result.current.stopTracking());

    expect(onImpression).not.toHaveBeenCalled();
  });
});
