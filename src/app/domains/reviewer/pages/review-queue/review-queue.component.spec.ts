import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthV2Service } from '../../../../core/auth/auth-v2.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ReviewQueueComponent } from './review-queue.component';

describe('ReviewQueueComponent', () => {
    let fixture: ComponentFixture<ReviewQueueComponent>;
    let sessionService: jasmine.SpyObj<SessionService>;
    let router: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        sessionService = jasmine.createSpyObj<SessionService>('SessionService', ['signOut']);
        router = jasmine.createSpyObj<Router>('Router', ['navigate']);
        router.navigate.and.resolveTo(true);
        const authV2Service = jasmine.createSpyObj<AuthV2Service>('AuthV2Service', ['getProfile']);
        authV2Service.getProfile.and.returnValue({ userId: 1, username: 'Revisor PescaGo', email: 'r@p.pe', role: 'REVIEWER' });

        await TestBed.configureTestingModule({
            imports: [ReviewQueueComponent],
            providers: [
                { provide: SessionService, useValue: sessionService },
                { provide: Router, useValue: router },
                { provide: AuthV2Service, useValue: authV2Service }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ReviewQueueComponent);
        fixture.detectChanges();
    });

    it('greets the reviewer', () => {
        expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Revisor PescaGo');
    });

    it('logs out to the sign-in page', () => {
        fixture.nativeElement.querySelector('.logout-button').click();

        expect(sessionService.signOut).toHaveBeenCalled();
        expect(router.navigate).toHaveBeenCalledWith(['/sign-in']);
    });
});
