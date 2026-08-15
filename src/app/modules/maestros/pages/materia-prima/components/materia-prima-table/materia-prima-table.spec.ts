import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MateriaPrimaTable } from './materia-prima-table';

describe('MateriaPrimaTable', () => {
  let component: MateriaPrimaTable;
  let fixture: ComponentFixture<MateriaPrimaTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MateriaPrimaTable]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MateriaPrimaTable);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
