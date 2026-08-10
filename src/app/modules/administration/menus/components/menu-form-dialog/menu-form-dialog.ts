import { Component, inject } from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {

  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import Swal from 'sweetalert2';

import { Menu } from '../../models/menu.model';
import { MenusService } from '../../services/menus.service';

@Component({
  selector: 'app-menu-form-dialog',
  standalone: true,
  templateUrl: './menu-form-dialog.html',
  styleUrl: './menu-form-dialog.scss',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ]
})
export class MenuFormDialogComponent {

  private readonly fb = inject(FormBuilder);

  private readonly service = inject(MenusService);

  private readonly dialogRef =
    inject(MatDialogRef<MenuFormDialogComponent>);



  form = this.fb.nonNullable.group({

    nombre: ['', Validators.required],

    ruta: ['', Validators.required],

    icono: ['', Validators.required],

    orden: [1, Validators.required]

  });



  save(): void {

    if (this.form.invalid) {

      this.form.markAllAsTouched();

      return;

    }

    this.service.create(this.form.getRawValue())
      .subscribe({

        next: (resp) => {

          Swal.fire({

            icon: 'success',

            title: 'Menú creado',

            text: resp.message,

            timer: 1800,

            showConfirmButton: false

          });

          this.dialogRef.close(true);

        }

      });

  }

  close(): void {

    this.dialogRef.close(false);

  }

}