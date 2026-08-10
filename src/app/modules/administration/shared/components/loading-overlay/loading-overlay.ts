import {
    ChangeDetectionStrategy,
    Component,
    Input
} from '@angular/core';

import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
    selector:'app-loading-overlay',
    standalone:true,
    imports:[
        MatProgressSpinnerModule
    ],
    templateUrl:'./loading-overlay.html',
    styleUrl:'./loading-overlay.scss',
    changeDetection:ChangeDetectionStrategy.OnPush
})
export class LoadingOverlay{

    @Input()
    loading=false;

}