import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app-footer.html',
  styleUrl: './app-footer.scss',
})
export class AppFooter {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly visible = signal(this.esPaginaPrincipal(this.router.url));

  year = new Date().getFullYear();

  version = '1.0.0';

  logo = 'assets/logos/bioandes-logo.jpeg';

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.visible.set(this.esPaginaPrincipal(event.urlAfterRedirects)));
  }

  private esPaginaPrincipal(url: string): boolean {
    return url.split(/[?#]/, 1)[0] === '/home';
  }
}
