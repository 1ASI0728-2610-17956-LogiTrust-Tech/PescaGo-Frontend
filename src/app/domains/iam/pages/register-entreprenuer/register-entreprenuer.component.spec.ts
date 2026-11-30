import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { RegisterEntreprenuerComponent } from './register-entreprenuer.component';

describe('RegisterEntreprenuerComponent', () => {
  let component: RegisterEntreprenuerComponent;
  let fixture: ComponentFixture<RegisterEntreprenuerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterEntreprenuerComponent],
      // legacy screens call the v1 API and read route params: give them a test HTTP backend and router
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegisterEntreprenuerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
