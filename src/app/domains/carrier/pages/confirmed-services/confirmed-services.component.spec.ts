import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { ConfirmedServicesComponent } from './confirmed-services.component';

describe('ConfirmedServicesComponent', () => {
  let component: ConfirmedServicesComponent;
  let fixture: ComponentFixture<ConfirmedServicesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmedServicesComponent],
      // legacy screens call the v1 API and read route params: give them a test HTTP backend and router
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConfirmedServicesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
