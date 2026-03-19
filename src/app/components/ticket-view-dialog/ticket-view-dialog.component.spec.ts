import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TicketViewDialogComponent } from './ticket-view-dialog.component';

describe('TicketViewDialogComponent', () => {
  let component: TicketViewDialogComponent;
  let fixture: ComponentFixture<TicketViewDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketViewDialogComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TicketViewDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
