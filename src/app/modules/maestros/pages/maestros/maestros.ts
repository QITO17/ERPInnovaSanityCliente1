import { SessionService } from '../../../../core/auth/session.service';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';

@Component({
  selector: 'app-maestros',
  standalone: true,
  imports: [
    MatIconModule,
    MatButtonModule,
    AppHeader,
    AppFooter
  ],
  templateUrl: './maestros.html',
  styleUrl: './maestros.scss'
})
export class Maestros {
 readonly session = inject(SessionService);

  constructor(
    private readonly router: Router
  ) { }


  volverAdministracion(): void {
    this.router.navigate(['/administracion']);
  }

  goTo(route: string): void {
    console.log('voy a ', route)
    this.router.navigate([route]);
  }

}