import { fireEvent, render, screen } from '@testing-library/react-native';

import { emptyExerciseForm } from '../domain/exercise-form';
import { ExerciseFormScreen } from './exercise-form-screen';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

function renderForm(onSubmit = jest.fn(), name = '') {
  return render(
    <ExerciseFormScreen
      title="Novo exercício"
      submitLabel="Criar exercício"
      initialValues={emptyExerciseForm(name)}
      existingNames={['Supino reto']}
      onSubmit={onSubmit}
    />,
  );
}

describe('ExerciseFormScreen', () => {
  it('shows what is missing and does not save', async () => {
    const onSubmit = jest.fn();
    await renderForm(onSubmit);

    await fireEvent.press(screen.getByText('Criar exercício'));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Dê um nome ao exercício.')).toBeTruthy();
    expect(screen.getByText('Escolha o músculo principal.')).toBeTruthy();
  });

  it('refuses a name already in the library', async () => {
    const onSubmit = jest.fn();
    await renderForm(onSubmit, 'supino RETO');

    await fireEvent.press(screen.getByText('Peito'));
    await fireEvent.press(screen.getByText('Criar exercício'));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Já existe um exercício com esse nome.')).toBeTruthy();
  });

  it('saves the filled-in exercise', async () => {
    const onSubmit = jest.fn();
    await renderForm(onSubmit, 'Remada');

    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Remada cavalinho');
    await fireEvent.press(screen.getByText('Costas (meio)'));
    await fireEvent.press(screen.getByText('Máquina'));
    await fireEvent.press(screen.getByText('Só repetições'));
    await fireEvent.changeText(
      screen.getByLabelText('Como fazer (opcional)'),
      'Apoie o peito.\nPuxe até o abdômen.',
    );
    await fireEvent.press(screen.getByText('Criar exercício'));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Remada cavalinho',
      primaryMuscle: 'middle back',
      equipment: 'machine',
      measurementType: 'reps',
      instructions: ['Apoie o peito.', 'Puxe até o abdômen.'],
    });
  });

  it('clears the equipment on a second tap', async () => {
    const onSubmit = jest.fn();
    await renderForm(onSubmit, 'Prancha');

    await fireEvent.press(screen.getByText('Abdômen'));
    await fireEvent.press(screen.getByText('Barra'));
    await fireEvent.press(screen.getByText('Barra'));
    await fireEvent.press(screen.getByText('Criar exercício'));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ equipment: null }));
  });
});
