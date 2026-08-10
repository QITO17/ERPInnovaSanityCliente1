import {
  ChangeDetectionStrategy,
  Component
} from '@angular/core';

import { UserFormComponent } from '../user-form/user-form';

@Component({
  selector: 'app-user-form-page',
  standalone: true,
  imports: [
    UserFormComponent
  ],
  templateUrl: './user-form-page.component.html',
  styleUrl: './user-form-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UserFormPageComponent {

  save(user: any) {

    console.log(user);

  }

}