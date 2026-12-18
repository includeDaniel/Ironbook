import { render, screen } from '@testing-library/react-native';

import { colors, typography } from '@/theme';

import { AppText } from './app-text';

describe('AppText', () => {
  it('uses the body variant and primary color by default', async () => {
    await render(<AppText>Treino A</AppText>);

    expect(screen.getByText('Treino A')).toHaveStyle({
      fontFamily: typography.body.fontFamily,
      color: colors.text.primary,
    });
  });

  it('applies the requested variant and tone', async () => {
    await render(
      <AppText variant="caption" tone="secondary">
        6 exercícios
      </AppText>,
    );

    expect(screen.getByText('6 exercícios')).toHaveStyle({
      fontSize: typography.caption.fontSize,
      color: colors.text.secondary,
    });
  });
});
