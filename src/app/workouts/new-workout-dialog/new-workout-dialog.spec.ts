import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NewWorkoutDialog } from './new-workout-dialog';

describe('NewWorkoutDialog', () => {
  let component: NewWorkoutDialog;
  let fixture: ComponentFixture<NewWorkoutDialog>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewWorkoutDialog]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewWorkoutDialog);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
