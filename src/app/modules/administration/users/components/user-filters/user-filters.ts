import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Output,
  inject
} from '@angular/core';

import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RolesService } from '../../../roles/services/roles.service';
import { Role } from '../../../roles/models/role.model';

@Component({
  selector: 'app-user-filters',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './user-filters.html',
  styleUrl: './user-filters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserFiltersComponent {

  private readonly fb = inject(FormBuilder);
  private readonly rolesService = inject(RolesService);
  roles: Role[] = [];

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.rolesService.getAll().subscribe({
      next: (response) => {
        this.roles = response.data;
      }
    });
  }

  @Output()
  search = new EventEmitter<any>();

  form = this.fb.group({
    search: [''],
    role: [''],
    status: ['']
  });
}