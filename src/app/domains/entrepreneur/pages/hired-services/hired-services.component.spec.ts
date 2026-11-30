import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { HiredServicesComponent } from './hired-services.component';

describe('HiredServicesComponent', () => {
  let component: HiredServicesComponent;
  let fixture: ComponentFixture<HiredServicesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HiredServicesComponent],
      // legacy screens call the v1 API and read route params: give them a test HTTP backend and router
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HiredServicesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
