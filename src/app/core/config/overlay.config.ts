import { OVERLAY_DEFAULT_CONFIG } from '@angular/cdk/overlay';

// Los popovers nativos usan la capa superior del navegador e ignoran el z-index
// de SweetAlert. Compartir las capas CSS mantiene las alertas delante de los formularios.
export const APP_OVERLAY_PROVIDER = {
  provide: OVERLAY_DEFAULT_CONFIG,
  useValue: { usePopover: false },
};
