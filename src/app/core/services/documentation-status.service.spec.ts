import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/enviroment';
import { DocumentationStatusService } from './documentation-status.service';

describe('DocumentationStatusService', () => {
    let service: DocumentationStatusService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [DocumentationStatusService, provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(DocumentationStatusService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it('asks for all carriers in one request, without duplicates or invalid ids', () => {
        service.forCarriers([3, 1, 3, 0, -2, 1.5]).subscribe();

        const request = httpMock.expectOne((req) => req.url === `${environment.apiUrl}/carriers/document-status`);
        expect(request.request.params.get('carrierIds')).toBe('3,1');
        request.flush([]);
    });

    it('does not call the backend when there are no carriers', () => {
        let result: unknown[] | undefined;
        service.forCarriers([]).subscribe((statuses) => (result = statuses));

        httpMock.expectNone(() => true);
        expect(result).toEqual([]);
    });

    it('respects the backend limit of 100 ids', () => {
        service.forCarriers(Array.from({ length: 150 }, (_, index) => index + 1)).subscribe();

        const request = httpMock.expectOne((req) => req.url.endsWith('/document-status'));
        expect(request.request.params.get('carrierIds')!.split(',').length).toBe(100);
        request.flush([]);
    });
});
