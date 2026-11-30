import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { OfferedPriceComponent } from './offered-price.component';

describe('OfferedPriceComponent', () => {
  let component: OfferedPriceComponent;
  let fixture: ComponentFixture<OfferedPriceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OfferedPriceComponent],
      // dialog opened from the requests page: test HTTP backend, router and the data the dialog receives
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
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

    fixture = TestBed.createComponent(OfferedPriceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
