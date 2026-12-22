import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ExerciseDemo, FRAME_MS } from './exercise-demo';

const images = ['https://example.com/0.jpg', 'https://example.com/1.jpg'];
const shownPosition = () =>
  screen.getByLabelText(/Supino, posição/, { includeHiddenElements: false }).props
    .accessibilityLabel;

describe('ExerciseDemo', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('alternates the start and end photos', async () => {
    await render(<ExerciseDemo name="Supino" images={images} />);
    expect(shownPosition()).toBe('Supino, posição Início');

    await act(() => jest.advanceTimersByTime(FRAME_MS));
    expect(shownPosition()).toBe('Supino, posição Fim');

    await act(() => jest.advanceTimersByTime(FRAME_MS));
    expect(shownPosition()).toBe('Supino, posição Início');
  });

  it('pauses on the position the user picks', async () => {
    await render(<ExerciseDemo name="Supino" images={images} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Fim' }));
    await act(() => jest.advanceTimersByTime(FRAME_MS * 3));

    expect(shownPosition()).toBe('Supino, posição Fim');
    expect(screen.getByRole('button', { name: 'Animar movimento' })).toBeTruthy();
  });

  it('shows a single photo without controls', async () => {
    await render(<ExerciseDemo name="Supino" images={images.slice(0, 1)} />);
    expect(screen.queryByRole('button', { name: 'Pausar animação' })).toBeNull();
  });
});
