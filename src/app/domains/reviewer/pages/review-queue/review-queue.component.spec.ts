import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthV2Service } from '../../../../core/auth/auth-v2.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ReviewV2Service } from '../../../../core/services/review-v2.service';
import { PageResource, ReviewQueueItem } from '../../../../shared/models/documents/review.models';
import { ReviewQueueComponent } from './review-queue.component';

describe('ReviewQueueComponent', () => {
    let fixture: ComponentFixture<ReviewQueueComponent>;
    let component: ReviewQueueComponent;
    let reviewService: jasmine.SpyObj<ReviewV2Service>;
    let sessionService: jasmine.SpyObj<SessionService>;

    const item = (overrides: Partial<ReviewQueueItem> = {}): ReviewQueueItem => ({
        id: 12, carrierId: 3, carrierName: 'Transportes Demo', vehicleId: 4, vehiclePlate: 'ABC-123',
        documentType: 'SOAT', status: 'PENDING_REVIEW', documentVersion: 2, blockingObservations: 1,
        totalObservations: 2, extractionEngine: 'gemini', uploadedAt: '2026-11-30T07:00:00Z', ...overrides
    });
    const page = (items: ReviewQueueItem[], totalPages = 1): PageResource<ReviewQueueItem> =>
        ({ items, page: 0, size: 20, totalElements: items.length, totalPages });

    async function setup(queryStatus: string | null = null): Promise<void> {
        reviewService = jasmine.createSpyObj<ReviewV2Service>('ReviewV2Service', ['queue', 'metrics']);
        reviewService.queue.and.returnValue(of(page([item()])));
        reviewService.metrics.and.returnValue(of({
            windowDays: 30, pendingReview: 4, uploadedInWindow: 10, decisionsInWindow: 6, approvedInWindow: 3,
            observedInWindow: 2, rejectedInWindow: 1, illegibleInWindow: 1, approvalRate: 0.5,
            averageHoursToFirstDecision: 5.25, averageCorrectionsPerDocument: 0.4
        }));
        sessionService = jasmine.createSpyObj<SessionService>('SessionService', ['signOut']);
        const authV2Service = jasmine.createSpyObj<AuthV2Service>('AuthV2Service', ['getProfile']);
        authV2Service.getProfile.and.returnValue({ userId: 1, username: 'Revisor PescaGo', email: 'r@p.pe', role: 'REVIEWER' });

        await TestBed.configureTestingModule({
            imports: [ReviewQueueComponent],
            providers: [
                provideRouter([]),
                { provide: ReviewV2Service, useValue: reviewService },
                { provide: SessionService, useValue: sessionService },
                { provide: AuthV2Service, useValue: authV2Service },
                {
                    provide: ActivatedRoute,
                    useValue: { snapshot: { queryParamMap: convertToParamMap(queryStatus ? { status: queryStatus } : {}) } }
                }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ReviewQueueComponent);
        component = fixture.componentInstance;
        spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
        fixture.detectChanges();
    }

    it('shows the pending queue with carrier, plate and blocking observations', async () => {
        await setup();
        const text: string = fixture.nativeElement.textContent;

        expect(reviewService.queue).toHaveBeenCalledWith('PENDING_REVIEW', 0);
        expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Revisor PescaGo');
        expect(text).toContain('SOAT');
        expect(text).toContain('ABC-123');
        expect(text).toContain('Transportes Demo');
        expect(text).toContain('1 importante');
        expect(fixture.nativeElement.querySelector('a.queue-item').getAttribute('href')).toBe('/reviewer/documents/12');
    });

    it('shows the KPIs for the report', async () => {
        await setup();
        const text: string = fixture.nativeElement.textContent;

        expect(text).toContain('Pendientes ahora');
        expect(text).toContain('50%');
        expect(text).toContain('5.3 h');
    });

    it('filters by status from the tabs and from the URL', async () => {
        await setup('OBSERVED');
        expect(reviewService.queue).toHaveBeenCalledWith('OBSERVED', 0);

        reviewService.queue.and.returnValue(of(page([])));
        component.selectTab('APPROVED');
        fixture.detectChanges();

        expect(reviewService.queue).toHaveBeenCalledWith('APPROVED', 0);
        expect(fixture.nativeElement.textContent).toContain('No hay documentos en este estado.');
    });

    it('still shows the queue when the metrics fail, and explains queue errors', async () => {
        await setup();
        reviewService.metrics.and.returnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
        reviewService.queue.and.returnValue(throwError(() => new HttpErrorResponse({ status: 403 })));

        component.refresh();
        fixture.detectChanges();

        expect(component.metrics).toBeNull();
        expect(component.loadError).toContain('permisos de revisor');
    });

    it('logs out to the sign-in page', async () => {
        await setup();
        fixture.nativeElement.querySelector('.logout-button').click();

        expect(sessionService.signOut).toHaveBeenCalled();
        expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/sign-in']);
    });
});
