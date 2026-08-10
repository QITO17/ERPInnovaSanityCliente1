import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RolesService } from '../../../roles/services/roles.service';
import { Role } from '../../../roles/models/role.model';

@Component({
    selector: 'app-assign-role-dialog',
    standalone: true,
    imports: [FormsModule],
    templateUrl: './assign-role-dialog.html',
    styleUrl: './assign-role-dialog.scss'
})
export class AssignRoleDialogComponent {

    constructor(private rolesService: RolesService) { }

    @Output()
    assign = new EventEmitter<string>();

    roles: Role[] = [];
    selected = '';

    ngOnInit() {
        this.rolesService.getAll().subscribe({
            next: (response) => {
                console.log(response.data);
                this.roles = response.data;
            }
        });
    }

}