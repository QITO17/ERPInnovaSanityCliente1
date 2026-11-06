import { describirCondicion } from './condiciones';

describe('Descripción de condiciones de calidad', () => {
  it('traduce operadores y conserva el cero en los límites', () => {
    expect(describirCondicion({ operador: 'MAYOR_QUE', valor1: '0' })).toBe('Es mayor que 0');
    expect(describirCondicion({ operador: 'ENTRE', valor1: '0', valor2: '4' })).toBe(
      'Está entre 0 y 4',
    );
  });
  it('presenta respuestas booleanas y ausencia de condición con textos claros', () => {
    expect(describirCondicion({ operador: 'IGUAL', valor1: 'false' })).toBe('Es igual a No');
    expect(describirCondicion()).toBe('Sin condición configurada');
    expect(describirCondicion({ operador: 'VACIO' })).toBe('Está vacío');
  });
});
