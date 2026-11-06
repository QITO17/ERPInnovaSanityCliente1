import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { capitalizarTexto, FormatoCamposService } from './formato-campos.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: '<input [formControl]="nombre" aria-label="Nombre" />',
})
class CampoPrueba {
  readonly nombre = new FormControl('');
}

describe('Formato compartido de campos', () => {
  beforeEach(() => TestBed.inject(FormatoCamposService).iniciar());
  afterEach(() => document.querySelectorAll('[data-prueba-campo]').forEach((c) => c.remove()));

  function input(control: string, valor: string, type = 'text') {
    const campo = document.createElement('input');
    campo.type = type;
    campo.setAttribute('formControlName', control);
    campo.value = valor;
    campo.setAttribute('data-prueba-campo', '');
    document.body.append(campo);
    return campo;
  }

  it('capitaliza una sola letra, conserva acentos y maneja textos vacíos', () => {
    expect(capitalizarTexto('  ÁREA DE CALIDAD ')).toBe('Área de calidad');
    expect(capitalizarTexto('¿ESTÁ LIMPIO?')).toBe('¿Está limpio?');
    expect(capitalizarTexto('')).toBe('');
    expect(capitalizarTexto('   ')).toBe('');
  });

  it('actualiza el control de Angular al salir del campo', () => {
    const fixture = TestBed.createComponent(CampoPrueba);
    fixture.detectChanges();
    const campo = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    campo.value = 'POLLO FRESCO';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('blur', { bubbles: true }));
    expect(campo.value).toBe('Pollo fresco');
    expect(fixture.componentInstance.nombre.value).toBe('Pollo fresco');
  });

  it('normaliza nombres aunque su ayuda mencione valores y respeta las excepciones explícitas', () => {
    const campo = input('nombre', 'VALOR POR DEBAJO DEL RANGO');
    campo.placeholder = 'Valor por debajo del rango';
    campo.dispatchEvent(new Event('blur'));
    expect(campo.value).toBe('Valor por debajo del rango');
    campo.setAttribute('data-conservar-formato', '');
    campo.value = 'calidad.ver';
    campo.dispatchEvent(new Event('blur'));
    expect(campo.value).toBe('calidad.ver');
  });

  it('conserva códigos, placas, correos, claves, lotes, unidades y búsquedas', () => {
    for (const control of [
      'codigo',
      'placa',
      'correo',
      'password',
      'loteProveedor',
      'simbolo',
      'busqueda',
      'usuario',
      'ruta',
      'icono',
      'permiso',
    ]) {
      const campo = input(control, 'ABCkg-123');
      campo.dispatchEvent(new Event('blur', { bubbles: true }));
      expect(campo.value).toBe('ABCkg-123');
    }
  });

  it('impide que la rueda cambie un número enfocado y permite el scroll fuera del campo', () => {
    const campo = input('cantidad', '12.5', 'number');
    campo.focus();
    const rueda = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
    campo.dispatchEvent(rueda);
    expect(rueda.defaultPrevented).toBe(true);
    expect(campo.value).toBe('12.5');
    campo.blur();
    const fuera = new WheelEvent('wheel', { deltaY: 100, bubbles: true, cancelable: true });
    campo.dispatchEvent(fuera);
    expect(fuera.defaultPrevented).toBe(false);
  });
});
