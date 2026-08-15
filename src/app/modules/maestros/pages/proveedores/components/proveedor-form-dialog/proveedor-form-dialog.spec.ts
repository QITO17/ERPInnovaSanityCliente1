import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProveedorFormDialog } from './proveedor-form-dialog';

describe('ProveedorFormDialog', () => {
  let component: ProveedorFormDialog;
  let fixture: ComponentFixture<ProveedorFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProveedorFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProveedorFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
