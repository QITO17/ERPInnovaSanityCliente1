import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-user-status-chip',
  standalone: true,
  templateUrl: './user-status-chip.html',
  styleUrl: './user-status-chip.scss'
})
export class UserStatusChip {

  @Input()

  active = false;

}