import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MateriaPrimaFormDialog } from './materia-prima-form-dialog';

describe('MateriaPrimaFormDialog', () => {
  let component: MateriaPrimaFormDialog;
  let fixture: ComponentFixture<MateriaPrimaFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MateriaPrimaFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MateriaPrimaFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
