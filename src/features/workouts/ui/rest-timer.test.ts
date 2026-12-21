import { restTimer, secondsLeft } from './rest-timer';

describe('restTimer', () => {
  afterEach(() => restTimer.stop());

  it('counts down from the start and can be adjusted', () => {
    restTimer.start(90, 0);
    expect(secondsLeft(restTimer.get()!, 18_000)).toBe(72);

    restTimer.adjust(15, 18_000);
    expect(secondsLeft(restTimer.get()!, 18_000)).toBe(87);
  });

  it('stops when adjusted below zero', () => {
    restTimer.start(10, 0);
    restTimer.adjust(-15, 0);
    expect(restTimer.get()).toBeNull();
  });

  it('notifies subscribers', () => {
    const listener = jest.fn();
    const unsubscribe = restTimer.subscribe(listener);
    restTimer.start(30);
    restTimer.stop();
    unsubscribe();
    restTimer.start(30);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
