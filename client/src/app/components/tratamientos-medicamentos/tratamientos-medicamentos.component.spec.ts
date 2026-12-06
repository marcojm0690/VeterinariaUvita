import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TratamientosMedicamentosComponent } from './tratamientos-medicamentos.component';

describe('TratamientosMedicamentosComponent', () => {
  let component: TratamientosMedicamentosComponent;
  let fixture: ComponentFixture<TratamientosMedicamentosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TratamientosMedicamentosComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TratamientosMedicamentosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
