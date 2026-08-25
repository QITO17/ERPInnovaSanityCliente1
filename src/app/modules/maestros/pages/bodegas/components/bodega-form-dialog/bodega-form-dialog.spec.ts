import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BodegaFormDialog } from './bodega-form-dialog';

describe('BodegaFormDialog', () => {
  let component: BodegaFormDialog;
  let fixture: ComponentFixture<BodegaFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BodegaFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BodegaFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
