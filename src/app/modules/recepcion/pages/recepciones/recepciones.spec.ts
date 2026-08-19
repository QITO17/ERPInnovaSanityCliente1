import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Recepciones } from './recepciones';

describe('Recepciones', () => {
  let component: Recepciones;
  let fixture: ComponentFixture<Recepciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Recepciones]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Recepciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
