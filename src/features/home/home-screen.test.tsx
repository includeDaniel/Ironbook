import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from './home-screen';

describe('HomeScreen', () => {
  it('mostra o nome do app', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Ironbook')).toBeTruthy();
  });
});
