import {
  Component,
  Input,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { LoginRequest } from '../../../../core/interfaces/login-request.interface';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent {

  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Input()
  logoUrl = '/assets/logos/logo_1.png';

  readonly hidePassword = signal(true);

  readonly loading = signal(false);

  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({

  correo: [
      '',
      [
        Validators.required,
        Validators.minLength(3)
      ]
    ],

  password: [
      '',
      [
        Validators.required,
        Validators.minLength(4)
      ]
    ]

  });

  get correo() {
    return this.form.controls.correo;
  }

  get password() {
    return this.form.controls.password;
  }

  readonly disabledButton = computed(() =>
    this.form.invalid || this.loading()
  );

  togglePassword(): void {
    this.hidePassword.update(v => !v);
  }

  login(): void {

    this.errorMessage.set('');

    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    this.loading.set(true);

    const credentials: LoginRequest = this.form.getRawValue();

    this.authService
      .login(credentials)
      .pipe(
        finalize(() => this.loading.set(false))
      )
      .subscribe({

        next: response => {

          console.log('LOGIN EXITOSO');
          console.log(response);

          // El AuthService ya guarda el token

          this.router.navigate(['/home']);

        },

        error: err => {

          console.error(err);

          this.errorMessage.set(
            err?.error?.message ??
            'Usuario o contraseña incorrectos.'
          );

        }

      });

  }

}