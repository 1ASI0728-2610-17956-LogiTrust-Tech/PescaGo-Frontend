import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../enviroments/enviroment';
import {
    CarrierDocument,
    DocumentReviewEvent,
    DocumentType,
    DocumentTypeInfo
} from '../../shared/models/documents/document.models';
import { MAX_UPLOAD_MB } from '../../shared/models/documents/document-labels';

/** HU-08 carrier endpoints. The JWT is added by authV2Interceptor (v2 URLs). */
@Injectable({ providedIn: 'root' })
export class DocumentsV2Service {

    private readonly baseUrl = `${environment.apiV2Url}/documents`;

    constructor(private http: HttpClient) {}

    listTypes(): Observable<DocumentTypeInfo[]> {
        return this.http.get<DocumentTypeInfo[]>(`${this.baseUrl}/types`);
    }

    listMine(includeHistory = false): Observable<CarrierDocument[]> {
        const params = includeHistory ? { includeHistory: 'true' } : undefined;
        return this.http.get<CarrierDocument[]>(`${this.baseUrl}/me`, { params });
    }

    get(id: number): Observable<CarrierDocument> {
        return this.http.get<CarrierDocument>(`${this.baseUrl}/${id}`);
    }

    upload(file: File, documentType: DocumentType, vehicleId: number | null): Observable<CarrierDocument> {
        const form = new FormData();
        form.append('file', file, file.name);
        form.append('documentType', documentType);
        if (vehicleId !== null) {
            form.append('vehicleId', String(vehicleId));
        }
        return this.http.post<CarrierDocument>(this.baseUrl, form);
    }

    correctFields(id: number, fields: Record<string, string>): Observable<CarrierDocument> {
        return this.http.put<CarrierDocument>(`${this.baseUrl}/${id}/fields`, { fields });
    }

    history(id: number): Observable<DocumentReviewEvent[]> {
        return this.http.get<DocumentReviewEvent[]>(`${this.baseUrl}/${id}/history`);
    }

    downloadFile(id: number): Observable<Blob> {
        return this.http.get(`${this.baseUrl}/${id}/file`, { responseType: 'blob' });
    }
}

/** Turns backend errors (ProblemDetail) into messages a carrier can act on. */
export function documentErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
        return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }
    switch (error.status) {
        case 0:
            return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
        case 400:
            return error.error?.detail
                ? `Revisa los datos: ${error.error.detail}`
                : 'Revisa los datos del formulario.';
        case 403:
            return 'No tienes permiso para esta acción.';
        case 404:
            return error.error?.detail === 'Vehicle not found for this carrier.'
                ? 'El vehículo elegido no pertenece a tu flota.'
                : 'No encontramos el documento o tu perfil de transportista.';
        case 409:
            return 'Este documento ya no se puede modificar (fue aprobado o rechazado). Sube una nueva versión si es necesario.';
        case 413:
            return `El archivo supera los ${MAX_UPLOAD_MB} MB permitidos.`;
        case 415:
            return 'Solo se aceptan archivos PDF, JPG o PNG.';
        case 502:
            return 'El almacenamiento de documentos no está disponible en este momento. Inténtalo en unos minutos.';
        default:
            return 'Ocurrió un error en el servidor. Inténtalo de nuevo.';
    }
}
