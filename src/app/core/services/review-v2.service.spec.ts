import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/enviroment';
import { ReviewV2Service, reviewErrorMessage } from './review-v2.service';

describe('ReviewV2Service', () => {
    let service: ReviewV2Service;
    let httpMock: HttpTestingController;
    const base = `${environment.apiV2Url}/review`;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [ReviewV2Service, provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(ReviewV2Service);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it('asks the queue for a status and page', () => {
        service.queue('OBSERVED', 2).subscribe();

        const request = httpMock.expectOne((req) => req.url === `${base}/documents`);
        expect(request.request.params.get('status')).toBe('OBSERVED');
        expect(request.request.params.get('page')).toBe('2');
        expect(request.request.params.get('size')).toBe('20');
        request.flush({ items: [], page: 2, size: 20, totalElements: 0, totalPages: 0 });
    });

    it('sends the decision with a trimmed comment, and without comment when empty', () => {
        service.decide(7, 'OBSERVED', '  Falta la página 2  ').subscribe();
        const observed = httpMock.expectOne(`${base}/documents/7/decision`);
        expect(observed.request.method).toBe('POST');
        expect(observed.request.body).toEqual({ decision: 'OBSERVED', comment: 'Falta la página 2' });
        observed.flush({});

        service.decide(7, 'APPROVED', '   ').subscribe();
        const approved = httpMock.expectOne(`${base}/documents/7/decision`);
        expect(approved.request.body).toEqual({ decision: 'APPROVED' });
        approved.flush({});
    });

    it('reads the reviewer detail and the metrics', () => {
        service.document(9).subscribe();
        httpMock.expectOne(`${base}/documents/9`).flush({});

        service.metrics().subscribe();
        const metrics = httpMock.expectOne((req) => req.url === `${base}/metrics`);
        expect(metrics.request.params.get('days')).toBe('30');
        metrics.flush({});
    });

    it('explains conflicts and permission problems', () => {
        expect(reviewErrorMessage(new HttpErrorResponse({ status: 409 }))).toContain('ya no está pendiente');
        expect(reviewErrorMessage(new HttpErrorResponse({ status: 403 }))).toContain('permisos de revisor');
        expect(reviewErrorMessage(new HttpErrorResponse({ status: 400, error: { detail: 'A comment is required.' } })))
            .toContain('A comment is required.');
    });
});
