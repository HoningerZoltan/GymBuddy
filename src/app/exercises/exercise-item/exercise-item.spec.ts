import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ExerciseItem } from './exercise-item';

describe('ExerciseItem', () => {
  let component: ExerciseItem;
  let fixture: ComponentFixture<ExerciseItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExerciseItem]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ExerciseItem);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
