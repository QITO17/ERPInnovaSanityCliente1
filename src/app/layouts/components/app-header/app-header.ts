import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginResponse } from '../../../core/interfaces/login-response.interface';
import { signal } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
  imports: [CommonModule, RouterLink, RouterLinkActive]
})
export class AppHeader {

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  logo = 'assets/logos/logo_1.png';

  readonly user = signal<LoginResponse | null>(null);

  ngOnInit(): void {
    this.authService.getProfile().subscribe({
      next: (resp) => {
        console.log(resp.data);
        this.user.set(resp.data);
      }
    });
  }

  logout(): void {

        this.authService.logout();

    }

}