import {
    ChangeDetectionStrategy,
    Component,
    Input
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';

@Component({
    selector:'app-empty-state',
    standalone:true,
    imports:[
        MatIconModule
    ],
    templateUrl:'./empty-state.html',
    styleUrl:'./empty-state.scss',
    changeDetection:ChangeDetectionStrategy.OnPush
})
export class EmptyState{

    @Input()
    icon='folder_open';

    @Input()
    title='Sin información';

    @Input()
    message='No existen registros';

}