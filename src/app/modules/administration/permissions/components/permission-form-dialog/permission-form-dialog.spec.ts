import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionFormDialog } from './permission-form-dialog';

describe('PermissionFormDialog', () => {
  let component: PermissionFormDialog;
  let fixture: ComponentFixture<PermissionFormDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionFormDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PermissionFormDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
