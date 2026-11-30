import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { SessionService, SignInError } from '../../../../core/auth/session.service';
import { SignInComponent } from './sign-in.component';

describe('SignInComponent', () => {
  let component: SignInComponent;
  let fixture: ComponentFixture<SignInComponent>;
  let sessionService: jasmine.SpyObj<SessionService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    sessionService = jasmine.createSpyObj<SessionService>('SessionService', ['signIn']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.resolveTo(true);

    await TestBed.configureTestingModule({
      imports: [SignInComponent],
      providers: [
        provideNoopAnimations(),
        { provide: SessionService, useValue: sessionService },
        { provide: Router, useValue: router }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SignInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function fill(email = 'ana@pescago.pe', password = 'secret123'): void {
    component.loginForm.setValue({ email, password });
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not call the backend while the form is invalid', () => {
    fill('no-es-un-correo', '');
    component.onSubmit();

    expect(sessionService.signIn).not.toHaveBeenCalled();
  });

  it('navigates to the home returned for the role', () => {
    sessionService.signIn.and.returnValue(of({
      homePath: '/reviewer/documents',
      profile: { userId: 1, username: 'r', email: 'r@pescago.pe', role: 'REVIEWER' }
    }));
    fill();

    component.onSubmit();

    expect(sessionService.signIn).toHaveBeenCalledWith('ana@pescago.pe', 'secret123');
    expect(router.navigate).toHaveBeenCalledWith(['/reviewer/documents']);
    expect(component.isSubmitting).toBeFalse();
  });

  it('shows a clear message for wrong credentials', () => {
    sessionService.signIn.and.returnValue(throwError(() => new SignInError('INVALID_CREDENTIALS')));
    fill();

    component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage).toContain('Correo o contraseña incorrectos');
    expect(fixture.nativeElement.querySelector('.form-error')?.textContent).toContain('Correo o contraseña incorrectos');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('shows a generic message for unexpected errors', () => {
    sessionService.signIn.and.returnValue(throwError(() => new Error('boom')));
    fill();

    component.onSubmit();

    expect(component.errorMessage).toContain('No se pudo iniciar sesión');
  });
});
