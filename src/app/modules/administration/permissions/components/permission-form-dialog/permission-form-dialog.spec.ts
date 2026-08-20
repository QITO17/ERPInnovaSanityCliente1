import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionFormDialogComponent } from './permission-form-dialog';
import { provideHttpClient } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

describe('PermissionFormDialog', () => {
  let component: PermissionFormDialogComponent;
  let fixture: ComponentFixture<PermissionFormDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionFormDialogComponent],
      providers: [
        provideHttpClient(),
        { provide: MAT_DIALOG_DATA, useValue: null },
        { provide: MatDialogRef, useValue: { close: () => undefined } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PermissionFormDialogComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
