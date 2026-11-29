import { describe, it, expect } from 'vitest';
import { cantidadSinCeros, decimal, mil, tipoDcto } from './inventario.utils';
describe('Cantidades y etiquetas de inventario', () => {
  it('quita los ceros sobrantes conservando las fracciones y toda la precisión', () => {
    expect(cantidadSinCeros('12.000')).toBe('12');
    expect(cantidadSinCeros('12.500')).toBe('12.5');
    expect(cantidadSinCeros('0.000')).toBe('0');
    expect(cantidadSinCeros('-0.010')).toBe('-0.01');
    expect(cantidadSinCeros('999999999999.999')).toBe('999999999999.999');
    expect(cantidadSinCeros(null)).toBe('');
  });
  it('calcula aumentos, disminuciones y cero sin redondeo binario', () => {
    expect(decimal(mil('0.300')! - mil('0.100')!)).toBe('0.200');
    expect(decimal(mil('0')! - mil('12.500')!)).toBe('-12.500');
    expect(decimal(mil('999999999999.999')! - mil('999999999999.998')!)).toBe('0.001');
    expect(decimal(mil('0')! - mil('0')!)).toBe('0.000');
    expect(mil(null)).toBeNull();
    expect(mil('12.500000')).toBe(12500n);
    expect(mil('12.000000')).toBe(12000n);
  });
  it('etiqueta los tipos reales sin inferirlos a partir del origen', () => {
    expect(tipoDcto('AJN')).toBe('AJN — Entrada por ajuste');
    expect(tipoDcto('AJS')).toBe('AJS — Salida por ajuste');
    expect(tipoDcto('TRN')).toBe('TRN — Entrada por traslado');
    expect(tipoDcto('TRS')).toBe('TRS — Salida por traslado');
    expect(tipoDcto('EN')).toBe('EN — Entrada por recepción');
    expect(tipoDcto('SA')).toBe('SA');
  });
});
