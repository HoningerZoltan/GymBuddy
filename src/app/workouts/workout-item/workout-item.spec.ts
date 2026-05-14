import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WorkoutItem } from './workout-item';

describe('WorkoutItem', () => {
  let component: WorkoutItem;
  let fixture: ComponentFixture<WorkoutItem>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkoutItem]
    })
    .compileComponents();

    fixture = TestBed.createComponent(WorkoutItem);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
