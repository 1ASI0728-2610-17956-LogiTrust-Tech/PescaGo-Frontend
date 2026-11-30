import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/enviroment';
import { AuthV2Service } from './auth-v2.service';
import { SessionService, SignInError, SignInResult } from './session.service';

describe('SessionService', () => {
    let service: SessionService;
    let httpMock: HttpTestingController;

    const loginUrl = `${environment.apiV2Url}/auth/login`;
    const profileUrl = `${environment.apiV2Url}/users/me/profile`;

    beforeEach(() => {
        localStorage.clear();
        TestBed.configureTestingModule({
            providers: [SessionService, AuthV2Service, provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(SessionService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.clear();
    });

    function answerLogin(role: string): void {
        const login = httpMock.expectOne(loginUrl);
        expect(login.request.method).toBe('POST');
        expect(login.request.body).toEqual({ email: 'user@pescago.pe', password: 'secret123' });
        expect(login.request.urlWithParams).not.toContain('secret123');
        login.flush({ accessToken: 'jwt-token', tokenType: 'Bearer', profile: { userId: 7, email: 'user@pescago.pe', role } });
    }

    it('opens a carrier session and keeps the legacy keys the v1 screens read', () => {
        let result: SignInResult | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe((value) => (result = value));

        answerLogin('CARRIER');
        httpMock.expectOne(profileUrl).flush({
            userId: 7, username: 'ana', email: 'user@pescago.pe', role: 'CARRIER',
            profile: { type: 'carrier', id: 31, userId: 7, name: 'Transportes del Mar' }
        });

        expect(result?.homePath).toBe('/carrier/home');
        expect(localStorage.getItem('pescago.v2.accessToken')).toBe('jwt-token');
        expect(localStorage.getItem('userId')).toBe('7');
        expect(localStorage.getItem('role')).toBe('carrier');
        expect(localStorage.getItem('carrierId')).toBe('31');
        expect(localStorage.getItem('carrierName')).toBe('Transportes del Mar');
    });

    it('opens an entrepreneur session', () => {
        let result: SignInResult | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe((value) => (result = value));

        answerLogin('ENTREPRENEUR');
        httpMock.expectOne(profileUrl).flush({
            userId: 7, username: 'luis', email: 'user@pescago.pe', role: 'ENTREPRENEUR',
            profile: { type: 'entrepreneur', id: 12, userId: 7, name: 'Pesquera Norte' }
        });

        expect(result?.homePath).toBe('/entrepreneur/home');
        expect(localStorage.getItem('role')).toBe('entrepreneur');
        expect(localStorage.getItem('entrepreneurId')).toBe('12');
        expect(localStorage.getItem('entrepreneurName')).toBe('Pesquera Norte');
        expect(localStorage.getItem('carrierId')).toBeNull();
    });

    it('sends reviewers to their queue without a business profile', () => {
        let result: SignInResult | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe((value) => (result = value));

        answerLogin('REVIEWER');
        httpMock.expectOne(profileUrl).flush({
            userId: 7, username: 'Revisor PescaGo', email: 'user@pescago.pe', role: 'REVIEWER', profile: null
        });

        expect(result?.homePath).toBe('/reviewer/documents');
        expect(localStorage.getItem('role')).toBe('reviewer');
    });

    it('maps 401 to INVALID_CREDENTIALS and leaves no session behind', () => {
        localStorage.setItem('carrierId', '99');
        let error: SignInError | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe({ error: (value) => (error = value) });

        httpMock.expectOne(loginUrl).flush({ title: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

        expect(error?.code).toBe('INVALID_CREDENTIALS');
        expect(localStorage.getItem('pescago.v2.accessToken')).toBeNull();
        expect(localStorage.getItem('carrierId')).toBeNull();
    });

    it('rejects a carrier user without carrier profile', () => {
        let error: SignInError | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe({ error: (value) => (error = value) });

        answerLogin('CARRIER');
        httpMock.expectOne(profileUrl).flush({ userId: 7, username: 'x', email: 'user@pescago.pe', role: 'CARRIER', profile: null });

        expect(error?.code).toBe('MISSING_PROFILE');
        expect(localStorage.getItem('pescago.v2.accessToken')).toBeNull();
    });

    it('rejects roles without a web home', () => {
        let error: SignInError | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe({ error: (value) => (error = value) });

        answerLogin('ADMIN');
        httpMock.expectOne(profileUrl).flush({ userId: 7, username: 'x', email: 'user@pescago.pe', role: 'ADMIN', profile: null });

        expect(error?.code).toBe('UNSUPPORTED_ROLE');
        expect(localStorage.getItem('userId')).toBeNull();
    });

    it('maps network failures to UNKNOWN', () => {
        let error: SignInError | undefined;
        service.signIn('user@pescago.pe', 'secret123').subscribe({ error: (value) => (error = value) });

        httpMock.expectOne(loginUrl).error(new ProgressEvent('error'), { status: 0 });

        expect(error?.code).toBe('UNKNOWN');
    });

    it('signOut clears v2 and legacy keys', () => {
        ['pescago.v2.accessToken', 'pescago.v2.profile', 'userId', 'role', 'carrierId', 'carrierName',
            'entrepreneurId', 'entrepreneurName'].forEach((key) => localStorage.setItem(key, 'x'));

        service.signOut();

        expect(localStorage.length).toBe(0);
    });

    it('knows the home of every supported role', () => {
        expect(SessionService.homePathFor('carrier')).toBe('/carrier/home');
        expect(SessionService.homePathFor('ENTREPRENEUR')).toBe('/entrepreneur/home');
        expect(SessionService.homePathFor('REVIEWER')).toBe('/reviewer/documents');
        expect(SessionService.homePathFor('LEGACY_USER')).toBeNull();
        expect(SessionService.homePathFor(null)).toBeNull();
    });
});
