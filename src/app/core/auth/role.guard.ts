import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CanonicalRole } from './auth-v2.models';
import { AuthV2Service } from './auth-v2.service';

/** Allows the route only with a v2 session whose role is one of `roles`; otherwise back to the login. */
export function roleGuard(...roles: CanonicalRole[]): CanActivateFn {
    return () => {
        const authV2Service = inject(AuthV2Service);
        const router = inject(Router);

        if (authV2Service.isAuthenticated() && roles.some((role) => authV2Service.hasRole(role))) {
            return true;
        }
        return router.createUrlTree(['/sign-in']);
    };
}

export const reviewerRoleGuard: CanActivateFn = roleGuard('REVIEWER');
