import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, switchMap, throwError } from 'rxjs';
import { AuthV2Service } from './auth-v2.service';
import { SessionProfile } from './auth-v2.models';

export type SignInErrorCode = 'INVALID_CREDENTIALS' | 'MISSING_PROFILE' | 'UNSUPPORTED_ROLE' | 'UNKNOWN';

export class SignInError extends Error {
    constructor(readonly code: SignInErrorCode) {
        super(code);
    }
}

export interface SignInResult {
    profile: SessionProfile;
    homePath: string;
}

/**
 * Single login for every role (HU-01 + HU-08). Uses the v2 JWT login and then writes the keys the
 * legacy v1 screens still read (userId, role, carrierId/carrierName, entrepreneurId/entrepreneurName),
 * so those screens keep working without changes. The password never travels in the URL.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {

    private static readonly LEGACY_KEYS = [
        'userId', 'role', 'carrierId', 'carrierName', 'entrepreneurId', 'entrepreneurName'
    ];

    constructor(private authV2Service: AuthV2Service) {}

    static homePathFor(role: string | null | undefined): string | null {
        switch ((role ?? '').toUpperCase()) {
            case 'CARRIER':
                return '/carrier/home';
            case 'ENTREPRENEUR':
                return '/entrepreneur/home';
            case 'REVIEWER':
                return '/reviewer/documents';
            default:
                return null;
        }
    }

    signIn(email: string, password: string): Observable<SignInResult> {
        this.signOut();
        return this.authV2Service.login(email, password).pipe(
            switchMap(() => this.authV2Service.loadProfile()),
            map((profile) => this.openSession(profile)),
            catchError((error: unknown) => {
                if (!(error instanceof SignInError)) {
                    this.signOut();
                }
                return throwError(() => this.toSignInError(error));
            })
        );
    }

    signOut(): void {
        this.authV2Service.logoutV2();
        SessionService.LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    }

    private openSession(profile: SessionProfile): SignInResult {
        const role = (profile.role ?? '').toUpperCase();
        const homePath = SessionService.homePathFor(role);
        if (!homePath) {
            this.signOut();
            throw new SignInError('UNSUPPORTED_ROLE');
        }

        const business = profile.profile;
        if ((role === 'CARRIER' || role === 'ENTREPRENEUR') && !business?.id) {
            this.signOut();
            throw new SignInError('MISSING_PROFILE');
        }

        localStorage.setItem('userId', String(profile.userId));
        localStorage.setItem('role', role.toLowerCase());
        if (role === 'CARRIER' && business) {
            localStorage.setItem('carrierId', String(business.id));
            localStorage.setItem('carrierName', business.name ?? '');
        }
        if (role === 'ENTREPRENEUR' && business) {
            localStorage.setItem('entrepreneurId', String(business.id));
            localStorage.setItem('entrepreneurName', business.name ?? '');
        }
        return { profile, homePath };
    }

    private toSignInError(error: unknown): SignInError {
        if (error instanceof SignInError) {
            return error;
        }
        if (error instanceof HttpErrorResponse && (error.status === 401 || error.status === 400)) {
            return new SignInError('INVALID_CREDENTIALS');
        }
        return new SignInError('UNKNOWN');
    }
}
