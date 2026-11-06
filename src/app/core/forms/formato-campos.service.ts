import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';

export function capitalizarTexto(valor: string): string {
  return valor
    .trim()
    .toLocaleLowerCase('es')
    .replace(/\p{L}/u, (letra) => letra.toLocaleUpperCase('es'));
}

@Injectable({ providedIn: 'root' })
export class FormatoCamposService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  iniciar(): void {
    // Delegation also covers dialogs rendered outside the routed component tree.
    const alSalir = (evento: Event) => {
      const campo = evento.target;
      if (!(campo instanceof HTMLInputElement || campo instanceof HTMLTextAreaElement)) return;
      if (
        campo.disabled ||
        campo.readOnly ||
        (campo instanceof HTMLInputElement && campo.type !== 'text')
      )
        return;
      const control = campo.getAttribute('formControlName') || campo.name;
      const identificador = [control, campo.id, control ? '' : campo.placeholder].join(' ');
      if (
        /codigo|código|code|placa|correo|email|ruta|route|icono|icon|permiso|permission|metodo|método|method|endpoint|color|usuario|username|identificador|password|contraseña|contrasena|clave|simbolo|símbolo|lote|guia|guía|precinto|url|token|documento|tel[eé]fono|modelo|valor|concentracion|concentración|buscar|búsqueda|busqueda|filtr/i.test(
          identificador,
        )
      )
        return;
      if (campo.getAttribute('role') === 'combobox' || campo.hasAttribute('data-conservar-formato'))
        return;
      const valor = capitalizarTexto(campo.value);
      if (campo.value === valor) return;
      campo.value = valor;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const alRueda = (evento: WheelEvent) => {
      const campo = evento.target;
      if (
        campo instanceof HTMLInputElement &&
        campo.type === 'number' &&
        this.document.activeElement === campo
      )
        evento.preventDefault();
    };
    this.document.addEventListener('blur', alSalir, true);
    this.document.addEventListener('wheel', alRueda, { capture: true, passive: false });
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('blur', alSalir, true);
      this.document.removeEventListener('wheel', alRueda, true);
    });
  }
}
