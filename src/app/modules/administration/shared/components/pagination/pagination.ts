import {
    ChangeDetectionStrategy,
    Component,
    EventEmitter,
    Input,
    Output
} from '@angular/core';

import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

@Component({
    selector: 'app-pagination',
    standalone: true,
    imports:[
        MatPaginatorModule
    ],
    templateUrl:'./pagination.html',
    styleUrl:'./pagination.scss',
    changeDetection:ChangeDetectionStrategy.OnPush
})
export class Pagination{

    @Input()
    length=0;

    @Input()
    pageSize=10;

    @Input()
    pageIndex=0;

    @Output()
    page=new EventEmitter<PageEvent>();

}