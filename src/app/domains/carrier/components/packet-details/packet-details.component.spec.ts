import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { PacketDetailsComponent } from './packet-details.component';

describe('PacketDetailsComponent', () => {
  let component: PacketDetailsComponent;
  let fixture: ComponentFixture<PacketDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PacketDetailsComponent],
      providers: [
        { provide: MatDialogRef, useValue: jasmine.createSpyObj('MatDialogRef', ['close']) },
        { provide: MAT_DIALOG_DATA, useValue: {
          request: {
            id: 1, weightTotal: 120, packageDescription: 'Pescado fresco', quantity: 4,
            dimensions: { height: 40, length: 60, width: 40 }
          },
          service: { id: 1 }
        } }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PacketDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
