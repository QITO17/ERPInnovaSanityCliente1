import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BodegaTable } from './bodega-table';

describe('BodegaTable', () => {
  let component: BodegaTable;
  let fixture: ComponentFixture<BodegaTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BodegaTable]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BodegaTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
