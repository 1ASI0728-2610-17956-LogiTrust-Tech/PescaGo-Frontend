import { CarrierDocument, DocumentStatus, DocumentType, DocumentationStatus } from './document.models';

/** Mirrors the HU-08b reviewer resources (/api/v2/review) and the HU-02 status (/api/v1/carriers/document-status). */

export type ReviewDecisionType = 'APPROVED' | 'OBSERVED' | 'REJECTED';

export interface ReviewQueueItem {
    id: number;
    carrierId: number;
    carrierName: string | null;
    vehicleId: number | null;
    vehiclePlate: string | null;
    documentType: DocumentType;
    status: DocumentStatus;
    documentVersion: number;
    blockingObservations: number;
    totalObservations: number;
    extractionEngine: string | null;
    uploadedAt: string;
}

export interface PageResource<T> {
    items: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
}

export interface ReviewDocument {
    document: CarrierDocument;
    carrierName: string | null;
    vehiclePlate: string | null;
}

export interface ReviewMetrics {
    windowDays: number;
    pendingReview: number;
    uploadedInWindow: number;
    decisionsInWindow: number;
    approvedInWindow: number;
    observedInWindow: number;
    rejectedInWindow: number;
    illegibleInWindow: number;
    approvalRate: number | null;
    averageHoursToFirstDecision: number | null;
    averageCorrectionsPerDocument: number | null;
}

export interface ReviewedDocumentSummary {
    documentType: DocumentType;
    vehicleId: number | null;
    expiresAt: string | null;
    reviewedAt: string;
}

export interface CarrierDocumentationStatusResource {
    carrierId: number;
    status: DocumentationStatus;
    reviewedDocuments: ReviewedDocumentSummary[];
    lastReviewedAt: string | null;
    notice: string;
}
