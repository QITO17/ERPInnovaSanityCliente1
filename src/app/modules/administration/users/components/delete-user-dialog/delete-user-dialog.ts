import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-delete-user-dialog',
  standalone: true,
  templateUrl: './delete-user-dialog.html',
  styleUrl: './delete-user-dialog.scss'
})
export class DeleteUserDialog {

  @Output()

  confirm = new EventEmitter<void>();

  @Output()

  cancel = new EventEmitter<void>();

}