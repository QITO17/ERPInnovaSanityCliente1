import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProductoFormDialog } from './producto-form-dialog';

describe('ProductoFormDialog', () => {
  let component: ProductoFormDialog;
  let fixture: ComponentFixture<ProductoFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductoFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProductoFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
