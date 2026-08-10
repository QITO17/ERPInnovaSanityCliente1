import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-table-actions',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './table-actions.html',
  styleUrl: './table-actions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TableActions {

  @Output()
  edit = new EventEmitter<void>();

  @Output()
  remove = new EventEmitter<void>();

  @Output()
  detail = new EventEmitter<void>();

}