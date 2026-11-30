import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../enviroments/enviroment';
import { CarrierDocumentationStatusResource } from '../../shared/models/documents/review.models';

/** HU-02 / CA-7: public documentation status of carriers (status, scope and dates only). */
@Injectable({ providedIn: 'root' })
export class DocumentationStatusService {

    /** Backend limit for the bulk endpoint. */
    static readonly MAX_BULK = 100;

    private readonly baseUrl = `${environment.apiUrl}/carriers`;

    constructor(private http: HttpClient) {}

    /** One request for the whole search page. Unknown ids are simply not returned. */
    forCarriers(carrierIds: number[]): Observable<CarrierDocumentationStatusResource[]> {
        const ids = [...new Set(carrierIds.filter((id) => Number.isInteger(id) && id > 0))]
            .slice(0, DocumentationStatusService.MAX_BULK);
        if (ids.length === 0) {
            return of([]);
        }
        return this.http.get<CarrierDocumentationStatusResource[]>(`${this.baseUrl}/document-status`, {
            params: { carrierIds: ids.join(',') }
        });
    }
}
