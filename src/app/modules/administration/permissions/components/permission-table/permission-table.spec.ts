import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionTableComponent } from './permission-table';

describe('PermissionTable', () => {
  let component: PermissionTableComponent;
  let fixture: ComponentFixture<PermissionTableComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionTableComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PermissionTableComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
