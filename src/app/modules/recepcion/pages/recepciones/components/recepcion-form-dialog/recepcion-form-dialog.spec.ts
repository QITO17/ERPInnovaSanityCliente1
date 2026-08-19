import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecepcionFormDialog } from './recepcion-form-dialog';

describe('RecepcionFormDialog', () => {
  let component: RecepcionFormDialog;
  let fixture: ComponentFixture<RecepcionFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RecepcionFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
