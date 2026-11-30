import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { RegisterCarrierComponent } from './register-carrier.component';

describe('RegisterCarrierComponent', () => {
  let component: RegisterCarrierComponent;
  let fixture: ComponentFixture<RegisterCarrierComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterCarrierComponent],
      // legacy screens call the v1 API and read route params: give them a test HTTP backend and router
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegisterCarrierComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
