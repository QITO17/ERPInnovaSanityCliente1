import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-search-toolbar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule
  ],
  templateUrl: './search-toolbar.html',
  styleUrl: './search-toolbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchToolbar {

  @Input()
  placeholder = 'Buscar...';

  @Input()
  buttonLabel = 'Nuevo';

  @Input()
  showCreate = true;

  @Input()
  showRefresh = true;

  @Output()
  search = new EventEmitter<string>();

  @Output()
  create = new EventEmitter<void>();

  @Output()
  refresh = new EventEmitter<void>();

  value = '';

}