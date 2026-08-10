import {
  ChangeDetectionStrategy,
  Component,
  Inject
} from '@angular/core';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [
    MatDialogModule,
    MatButtonModule
  ],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConfirmDialog {

  constructor(
    private dialog: MatDialogRef<ConfirmDialog>,
    @Inject(MAT_DIALOG_DATA)
    public data:any
  ){}

  close(){

      this.dialog.close(false);

  }

  confirm(){

      this.dialog.close(true);

  }

}