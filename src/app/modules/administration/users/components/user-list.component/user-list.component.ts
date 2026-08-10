import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal
} from '@angular/core';

import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UsersService } from '../../services/users.service';
import { User } from '../../models/user.model';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';


@Component({
  selector: 'app-user-list',
  imports: [MatFormFieldModule, MatTableModule, MatInputModule, MatIconModule, MatButtonModule, MatSelectModule, MatProgressSpinnerModule, MatCardModule],
  templateUrl: './user-list.component.html',
  standalone: true,
  styleUrl: './user-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserListComponent implements OnInit {

  private readonly usersService = inject(UsersService);

  private readonly router = inject(Router);

  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);

  readonly users = signal<User[]>([]); 

  dataSource = new MatTableDataSource<User>();


  readonly displayedColumns = [

    'nombre',

    'correo',

    'rol',

    'estado',

    'acciones'

  ];

  ngOnInit(): void {

    this.loadUsers();

  }

  loadUsers(): void {

    this.loading.set(true);

    this.usersService
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: response => {

          this.users.set(response.data);

          this.loading.set(false);

        },

        error: () => {

          this.loading.set(false);

        }

      });

  }

  create(): void {

    this.router.navigate(['administracion/usuarios/nuevo']);

  }

  edit(user: User): void {

    this.router.navigate([
      'administracion/usuarios',
      user.id
    ]);

  }

  delete(user: User): void {

    console.log(user);

  }

}