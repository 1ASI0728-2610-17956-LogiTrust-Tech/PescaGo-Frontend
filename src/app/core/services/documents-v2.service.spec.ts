import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../enviroments/enviroment';
import { DocumentsV2Service, documentErrorMessage } from './documents-v2.service';

describe('DocumentsV2Service', () => {
    let service: DocumentsV2Service;
    let httpMock: HttpTestingController;
    const base = `${environment.apiV2Url}/documents`;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [DocumentsV2Service, provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(DocumentsV2Service);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => httpMock.verify());

    it('uploads the file, type and vehicle as multipart form data', () => {
        const file = new File(['%PDF-1.7'], 'soat.pdf', { type: 'application/pdf' });
        service.upload(file, 'SOAT', 4).subscribe();

        const request = httpMock.expectOne(base);
        expect(request.request.method).toBe('POST');
        const body = request.request.body as FormData;
        expect((body.get('file') as File).name).toBe('soat.pdf');
        expect(body.get('documentType')).toBe('SOAT');
        expect(body.get('vehicleId')).toBe('4');
        request.flush({});
    });

    it('omits vehicleId for documents without vehicle', () => {
        service.upload(new File(['x'], 'licencia.png', { type: 'image/png' }), 'DRIVER_LICENSE', null).subscribe();

        const body = httpMock.expectOne(base).request.body as FormData;
        expect(body.has('vehicleId')).toBeFalse();
    });

    it('sends corrections wrapped in "fields"', () => {
        service.correctFields(9, { validTo: '15/06/2030' }).subscribe();

        const request = httpMock.expectOne(`${base}/9/fields`);
        expect(request.request.method).toBe('PUT');
        expect(request.request.body).toEqual({ fields: { validTo: '15/06/2030' } });
        request.flush({});
    });

    it('asks for the history flag only when needed', () => {
        service.listMine().subscribe();
        expect(httpMock.expectOne(`${base}/me`).request.params.has('includeHistory')).toBeFalse();

        service.listMine(true).subscribe();
        expect(httpMock.expectOne((req) => req.url === `${base}/me`).request.params.get('includeHistory')).toBe('true');
    });

    it('downloads the original file as a blob', () => {
        service.downloadFile(3).subscribe();

        const request = httpMock.expectOne(`${base}/3/file`);
        expect(request.request.responseType).toBe('blob');
        request.flush(new Blob(['x']));
    });

    it('translates backend errors into actionable messages', () => {
        const err = (status: number, detail?: string) =>
            new HttpErrorResponse({ status, error: detail ? { detail } : null });

        expect(documentErrorMessage(err(413))).toContain('5 MB');
        expect(documentErrorMessage(err(415))).toContain('PDF, JPG o PNG');
        expect(documentErrorMessage(err(404, 'Vehicle not found for this carrier.'))).toContain('no pertenece a tu flota');
        expect(documentErrorMessage(err(409))).toContain('ya no se puede modificar');
        expect(documentErrorMessage(err(400, 'SOAT must be linked'))).toContain('SOAT must be linked');
        expect(documentErrorMessage(err(0))).toContain('conexión');
        expect(documentErrorMessage(new Error('x'))).toContain('inesperado');
    });
});
