import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, exhaustMap, filter, fromEvent, merge, timer } from 'rxjs';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class SessionSyncService {
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly destroyRef = inject(DestroyRef);

  iniciar(): void {
    merge(timer(60000, 60000), fromEvent(window, 'focus'))
      .pipe(
        filter(() => this.session.isAuthenticated() && document.visibilityState !== 'hidden'),
        exhaustMap(() =>
          this.auth.getProfile().pipe(
            catchError((error) => {
              if (error.status === 401 || error.status === 403) this.auth.logout();
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }
}
