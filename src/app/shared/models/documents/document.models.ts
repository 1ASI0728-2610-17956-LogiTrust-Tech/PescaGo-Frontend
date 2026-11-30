/** Mirrors the HU-08 backend resources (/api/v2/documents). */

export type DocumentType = 'SOAT' | 'VEHICLE_REGISTRATION' | 'DRIVER_LICENSE' | 'SANITARY_CERTIFICATE';

export type DocumentStatus =
    | 'UPLOADED'
    | 'ILLEGIBLE'
    | 'PENDING_REVIEW'
    | 'OBSERVED'
    | 'APPROVED'
    | 'REJECTED'
    | 'SUPERSEDED'
    | 'EXPIRED';

export type ObservationSeverity = 'INFO' | 'WARNING' | 'BLOCKING';

export type DocumentationStatus = 'REVIEWED' | 'IN_REVIEW' | 'WITH_OBSERVATIONS' | 'NO_DOCUMENTS';

export interface DocumentTypeInfo {
    type: DocumentType;
    requiresVehicle: boolean;
    expiryField: string | null;
    requiredFields: string[];
}

export interface ExtractedFieldResource {
    key: string;
    value: string | null;
    extractedValue: string | null;
    correctedValue: string | null;
    confidence: number | null;
    corrected: boolean;
}

export interface DocumentObservationResource {
    code: string;
    severity: ObservationSeverity;
    fieldKey: string | null;
    message: string;
}

export interface ExtractionResource {
    engine: string;
    model: string | null;
    durationMs: number | null;
    error: string | null;
}

export interface ReviewDecisionResource {
    decision: 'APPROVED' | 'OBSERVED' | 'REJECTED';
    comment: string | null;
    decidedAt: string;
}

export interface CarrierDocument {
    id: number;
    carrierId: number;
    vehicleId: number | null;
    documentType: DocumentType;
    status: DocumentStatus;
    documentVersion: number;
    originalFilename: string;
    contentType: string;
    sizeBytes: number;
    expiresAt: string | null;
    fields: ExtractedFieldResource[];
    observations: DocumentObservationResource[];
    extraction: ExtractionResource | null;
    decision: ReviewDecisionResource | null;
    createdAt: string;
    updatedAt: string;
}

export interface DocumentReviewEvent {
    action: string;
    fromStatus: DocumentStatus | null;
    toStatus: DocumentStatus;
    actorRole: 'CARRIER' | 'REVIEWER' | 'SYSTEM' | string;
    detail: string | null;
    occurredAt: string;
}
