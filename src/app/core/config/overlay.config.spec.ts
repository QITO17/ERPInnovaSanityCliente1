import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { OverlayContainer } from '@angular/cdk/overlay';
import Swal from 'sweetalert2';
import { APP_OVERLAY_PROVIDER } from './overlay.config';
import { appConfig } from '../../app.config';

@Component({
  standalone: true,
  imports: [MatDialogModule],
  template:
    '<h2 mat-dialog-title>Formulario de prueba</h2><mat-dialog-content><input aria-label="Nombre" value="Datos sin guardar" /></mat-dialog-content>',
})
class FormularioPrueba {}

describe('Alertas sobre formularios en todos los módulos', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((media: string) => ({
        matches: false,
        media,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    TestBed.configureTestingModule({ providers: [APP_OVERLAY_PROVIDER] });
  });
  afterEach(() => {
    Swal.close();
    TestBed.inject(MatDialog).closeAll();
    vi.unstubAllGlobals();
  });

  it('aplica la política de capas en el arranque real de la aplicación', () => {
    expect(appConfig.providers).toContain(APP_OVERLAY_PROVIDER);
  });

  it('mantiene formularios anidados fuera de la capa nativa incluso en navegadores con popovers', () => {
    const anterior = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover');
    const mostrar = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value: mostrar,
    });
    try {
      const dialog = TestBed.inject(MatDialog);
      dialog.open(FormularioPrueba, { enterAnimationDuration: 0, exitAnimationDuration: 0 });
      dialog.open(FormularioPrueba, { enterAnimationDuration: 0, exitAnimationDuration: 0 });
      const contenedor = TestBed.inject(OverlayContainer).getContainerElement();
      expect(contenedor.querySelectorAll('mat-dialog-container').length).toBe(2);
      expect(contenedor.querySelector('[popover]')).toBeNull();
      expect(mostrar).not.toHaveBeenCalled();
    } finally {
      if (anterior) Object.defineProperty(HTMLElement.prototype, 'showPopover', anterior);
      else delete (HTMLElement.prototype as any).showPopover;
    }
  });

  it.each(['error', 'warning', 'question', 'success'] as const)(
    'permite confirmar una alerta %s sin cerrar ni perder los datos del formulario',
    async (icon) => {
      const dialog = TestBed.inject(MatDialog);
      const ref = dialog.open(FormularioPrueba, {
        enterAnimationDuration: 0,
        exitAnimationDuration: 0,
      });
      const cerrado = vi.fn();
      ref.afterClosed().subscribe(cerrado);
      const respuesta = Swal.fire({
        icon,
        title: 'Aviso de prueba',
        confirmButtonText: 'Aceptar',
        animation: false,
      });
      await vi.waitFor(() => expect(Swal.getConfirmButton()).toBeTruthy());
      Swal.getConfirmButton()!.click();
      expect((await respuesta).isConfirmed).toBe(true);
      expect(cerrado).not.toHaveBeenCalled();
      expect(
        TestBed.inject(OverlayContainer)
          .getContainerElement()
          .querySelector<HTMLInputElement>('input')!.value,
      ).toBe('Datos sin guardar');
    },
  );

  it('conserva el formulario al cancelar una confirmación de Producción', async () => {
    TestBed.inject(MatDialog).open(FormularioPrueba, {
      enterAnimationDuration: 0,
      exitAnimationDuration: 0,
    });
    const avisos = Swal.mixin({ customClass: { container: 'produccion-alert-container' } });
    const respuesta = avisos.fire({
      title: '¿Confirmar?',
      showCancelButton: true,
      animation: false,
    });
    await vi.waitFor(() => expect(Swal.getCancelButton()).toBeTruthy());
    Swal.getCancelButton()!.click();
    expect((await respuesta).isDismissed).toBe(true);
    expect(TestBed.inject(MatDialog).openDialogs.length).toBe(1);
  });
});
