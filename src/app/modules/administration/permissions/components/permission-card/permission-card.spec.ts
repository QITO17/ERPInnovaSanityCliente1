import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PermissionCard } from './permission-card';

describe('PermissionCard', () => {
  let component: PermissionCard;
  let fixture: ComponentFixture<PermissionCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PermissionCard]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PermissionCard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
