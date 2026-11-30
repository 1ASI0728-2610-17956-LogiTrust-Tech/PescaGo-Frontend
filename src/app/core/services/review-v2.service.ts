import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../enviroments/enviroment';
import { DocumentStatus } from '../../shared/models/documents/document.models';
import {
    PageResource,
    ReviewDecisionType,
    ReviewDocument,
    ReviewMetrics,
    ReviewQueueItem
} from '../../shared/models/documents/review.models';
import { CarrierDocument } from '../../shared/models/documents/document.models';

/** HU-08b reviewer endpoints (role REVIEWER). The JWT is added by authV2Interceptor. */
@Injectable({ providedIn: 'root' })
export class ReviewV2Service {

    static readonly PAGE_SIZE = 20;

    private readonly baseUrl = `${environment.apiV2Url}/review`;

    constructor(private http: HttpClient) {}

    queue(status: DocumentStatus, page = 0, size = ReviewV2Service.PAGE_SIZE): Observable<PageResource<ReviewQueueItem>> {
        return this.http.get<PageResource<ReviewQueueItem>>(`${this.baseUrl}/documents`, {
            params: { status, page: String(page), size: String(size) }
        });
    }

    document(id: number): Observable<ReviewDocument> {
        return this.http.get<ReviewDocument>(`${this.baseUrl}/documents/${id}`);
    }

    decide(id: number, decision: ReviewDecisionType, comment: string | null): Observable<CarrierDocument> {
        const body = comment && comment.trim() ? { decision, comment: comment.trim() } : { decision };
        return this.http.post<CarrierDocument>(`${this.baseUrl}/documents/${id}/decision`, body);
    }

    metrics(days = 30): Observable<ReviewMetrics> {
        return this.http.get<ReviewMetrics>(`${this.baseUrl}/metrics`, { params: { days: String(days) } });
    }
}

/** Backend errors in words a reviewer can act on. */
export function reviewErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
        return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }
    switch (error.status) {
        case 0:
            return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
        case 400:
            return error.error?.detail ? `Revisa la decisión: ${error.error.detail}` : 'Revisa la decisión y el comentario.';
        case 401:
        case 403:
            return 'Tu sesión no tiene permisos de revisor. Vuelve a iniciar sesión.';
        case 404:
            return 'No encontramos este documento.';
        case 409:
            return 'Este documento ya no está pendiente: otra persona lo decidió o el transportista subió una nueva versión.';
        default:
            return 'Ocurrió un error en el servidor. Inténtalo de nuevo.';
    }
}
