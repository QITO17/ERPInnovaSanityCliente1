import { Component, OnInit, inject } from '@angular/core';

import { AppHeader } from '../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../layouts/components/app-footer/app-footer';

import { MenuTableComponent } from './components/menu-table/menu-table';
import { MenuFormDialogComponent } from './components/menu-form-dialog/menu-form-dialog';

import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import Swal from 'sweetalert2';

import { Menu } from './models/menu.model';
import { MenusService } from './services/menus.service';

@Component({
  selector: 'app-menus',
  standalone: true,
  imports: [AppHeader, AppFooter, MenuTableComponent, MatButtonModule, MatIconModule],
  templateUrl: './menus.html',
  styleUrl: './menus.css',
})
export class Menus implements OnInit {
  private readonly router = inject(Router);
  private readonly service = inject(MenusService);

  private readonly dialog = inject(MatDialog);

  menus: Menu[] = [];

  volverAdministracion(): void {
    void this.router.navigate(['/administracion']);
  }

  ngOnInit(): void {
    this.loadMenus();
  }

  loadMenus(): void {
    this.service.getAll().subscribe({
      next: (resp) => {
        this.menus = resp.data;
      },
    });
  }

  create(): void {
    this.dialog
      .open(MenuFormDialogComponent)
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.loadMenus();
        }
      });
  }

  edit(menu: Menu): void {
    this.dialog
      .open(MenuFormDialogComponent, {
        data: menu,
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) {
          this.loadMenus();
        }
      });
  }

  delete(menu: Menu): void {
    Swal.fire({
      title: '¿Eliminar menú?',

      text: menu.nombre,

      icon: 'warning',

      showCancelButton: true,

      confirmButtonText: 'Eliminar',

      cancelButtonText: 'Cancelar',

      confirmButtonColor: '#d33',
    }).then((result) => {
      if (!result.isConfirmed) {
        return;
      }

      this.service.delete(menu.id).subscribe({
        next: (resp) => {
          Swal.fire({
            icon: 'success',

            title: 'Correcto',

            text: resp.message,

            timer: 1800,

            showConfirmButton: false,
          });

          this.loadMenus();
        },
      });
    });
  }
}
