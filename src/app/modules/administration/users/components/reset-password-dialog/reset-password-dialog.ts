import {
    Component,
    EventEmitter,
    Output
} from '@angular/core';
import { FormsModule } from '@angular/forms';
@Component({
    selector: 'app-reset-password-dialog',
    standalone: true,
    imports: [FormsModule],
    templateUrl: './reset-password-dialog.html',
    styleUrl: './reset-password-dialog.scss'
})
export class ResetPasswordDialogComponent {

    @Output()

    reset = new EventEmitter<string>();

    password = '';

}