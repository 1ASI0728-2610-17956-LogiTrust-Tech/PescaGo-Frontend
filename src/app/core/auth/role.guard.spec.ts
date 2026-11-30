import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthV2Service } from './auth-v2.service';
import { reviewerRoleGuard, roleGuard } from './role.guard';

describe('roleGuard', () => {
    let authV2Service: jasmine.SpyObj<AuthV2Service>;
    let router: jasmine.SpyObj<Router>;
    const redirect = {} as UrlTree;

    beforeEach(() => {
        authV2Service = jasmine.createSpyObj<AuthV2Service>('AuthV2Service', ['isAuthenticated', 'hasRole']);
        router = jasmine.createSpyObj<Router>('Router', ['createUrlTree']);
        router.createUrlTree.and.returnValue(redirect);
        TestBed.configureTestingModule({
            providers: [
                { provide: AuthV2Service, useValue: authV2Service },
                { provide: Router, useValue: router }
            ]
        });
    });

    const run = (guard: ReturnType<typeof roleGuard>) =>
        TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

    it('lets reviewers in', () => {
        authV2Service.isAuthenticated.and.returnValue(true);
        authV2Service.hasRole.and.callFake((role) => role === 'REVIEWER');

        expect(run(reviewerRoleGuard)).toBeTrue();
    });

    it('sends carriers trying the reviewer area back to the login', () => {
        authV2Service.isAuthenticated.and.returnValue(true);
        authV2Service.hasRole.and.callFake((role) => role === 'CARRIER');

        expect(run(reviewerRoleGuard)).toBe(redirect);
        expect(router.createUrlTree).toHaveBeenCalledWith(['/sign-in']);
    });

    it('requires a session', () => {
        authV2Service.isAuthenticated.and.returnValue(false);
        authV2Service.hasRole.and.returnValue(true);

        expect(run(roleGuard('CARRIER', 'ENTREPRENEUR'))).toBe(redirect);
    });

    it('accepts any of several roles', () => {
        authV2Service.isAuthenticated.and.returnValue(true);
        authV2Service.hasRole.and.callFake((role) => role === 'ENTREPRENEUR');

        expect(run(roleGuard('CARRIER', 'ENTREPRENEUR'))).toBeTrue();
    });
});
