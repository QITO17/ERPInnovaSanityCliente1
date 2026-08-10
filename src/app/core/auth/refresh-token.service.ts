import { Injectable, inject } from '@angular/core';

import {
    BehaviorSubject,
    Observable,
    filter,
    finalize,
    map,
    switchMap,
    take,
    tap
} from 'rxjs';

import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

@Injectable({
    providedIn: 'root'
})
export class RefreshTokenService {

    private readonly authService = inject(AuthService);

    private readonly tokenStorage = inject(TokenStorageService);

    private refreshing = false;

    private readonly refreshSubject =
        new BehaviorSubject<string | null>(null);

    refresh(): Observable<string> {

        if (!this.refreshing) {

            this.refreshing = true;

            this.refreshSubject.next(null);

            return this.authService.refreshToken().pipe(

                tap(response => {

                    this.tokenStorage.setToken(
                        response.data.token
                    );

                    this.tokenStorage.setRefreshToken(
                        response.data.refreshToken
                    );

                    this.refreshSubject.next(
                        response.data.token
                    );

                }),

                map(response => response.data.token),

                finalize(() => {

                    this.refreshing = false;

                })

            );

        }

        return this.refreshSubject.pipe(

            filter(token => token !== null),

            take(1),

            map(token => token!)

        );

    }

}