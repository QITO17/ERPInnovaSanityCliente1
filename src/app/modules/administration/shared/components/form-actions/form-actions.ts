import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-form-actions',
  standalone: true,
  imports: [
    MatButtonModule
  ],
  templateUrl: './form-actions.html',
  styleUrl: './form-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FormActionsComponent {

  @Input()
  loading = false;

  @Input()
  saveText = 'Guardar';

  @Input()
  cancelText = 'Cancelar';

  @Output()
  save = new EventEmitter<void>();

  @Output()
  cancel = new EventEmitter<void>();

}