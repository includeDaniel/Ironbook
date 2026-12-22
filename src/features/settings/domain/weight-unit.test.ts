import { createWeightFormat, fromKg, KG_PER_LB, toKg } from './weight-unit';

describe('weight unit conversion', () => {
  it('keeps kg unchanged', () => {
    expect(fromKg(62.5, 'kg')).toBe(62.5);
    expect(toKg(62.5, 'kg')).toBe(62.5);
  });

  it('converts between kg and lb', () => {
    expect(toKg(1, 'lb')).toBe(KG_PER_LB);
    expect(fromKg(100, 'lb')).toBeCloseTo(220.462, 3);
  });
});

describe('createWeightFormat', () => {
  const kg = createWeightFormat('kg');
  const lb = createWeightFormat('lb');

  it('formats in kg', () => {
    expect(kg.weight(62.5)).toBe('62,5 kg');
    expect(kg.volume(9870.4)).toBe('9.870 kg');
    expect(kg.setPair(60, 10)).toBe('60 × 10');
    expect(kg.parse('62,5')).toBe(62.5);
  });

  it('formats in lb', () => {
    expect(lb.weight(100, 1)).toBe('220,5 lb');
    expect(lb.volume(1000)).toBe('2.205 lb');
    expect(lb.setPair(null, 12)).toBe('12');
    expect(lb.setPair(null, null)).toBe('–');
  });

  it('round-trips what the user typed in lb', () => {
    const stored = lb.parse('45');
    expect(stored).toBeCloseTo(20.4117, 4);
    expect(lb.number(stored!)).toBe('45');
    expect(lb.parse('')).toBeNull();
  });
});
