import { describe, expect, it } from 'vitest';
import { frameUrl, isPhone, layFrame, readFrame } from '../src/utils/layar';

describe('layar mendatar', () => {
  it('turns the game only when the phone is upright', () => {
    expect(layFrame(390, 844)).toEqual({ width: 844, height: 390, transform: 'translateX(390px) rotate(90deg)' });
    expect(layFrame(844, 390)).toEqual({ width: 844, height: 390, transform: 'none' });
  });

  it('tells the sideways window whether to go straight on', () => {
    const read = (lanjut: boolean) => readFrame(new URL(frameUrl('/', lanjut), 'https://contoh.id').search);
    expect(read(true)).toEqual({ framed: true, lanjut: true });
    expect(read(false)).toEqual({ framed: true, lanjut: false });
    expect(readFrame('?lanjut=1')).toEqual({ framed: false, lanjut: false });
  });

  it('is offered to phones, not to tablets or laptops', () => {
    expect(isPhone(390, 844, true)).toBe(true);
    expect(isPhone(844, 390, true)).toBe(true);
    expect(isPhone(820, 1180, true)).toBe(false);
    expect(isPhone(500, 800, false)).toBe(false);
  });
});
