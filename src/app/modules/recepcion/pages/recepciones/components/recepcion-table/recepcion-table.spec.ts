import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecepcionTable } from './recepcion-table';

describe('RecepcionTable', () => {
  let component: RecepcionTable;
  let fixture: ComponentFixture<RecepcionTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionTable]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RecepcionTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
