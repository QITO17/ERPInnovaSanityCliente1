import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule
  ],
  templateUrl: './page-header.html',
  styleUrls: ['./page-header.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PageHeader {

  @Input({ required: true })
  title!: string;

  @Input()
  subtitle = '';

  @Input()
  icon = 'dashboard';

  @Input()
  showDivider = true;

}