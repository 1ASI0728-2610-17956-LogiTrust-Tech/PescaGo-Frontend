import { CarrierDocument, DocumentTypeInfo } from './document.models';

/** Test fixtures shared by HU-08 component specs. */
export const TEST_DOCUMENT_TYPES: DocumentTypeInfo[] = [
    { type: 'SOAT', requiresVehicle: true, expiryField: 'validTo', requiredFields: ['plate', 'policyNumber', 'insurer', 'validFrom', 'validTo'] },
    { type: 'VEHICLE_REGISTRATION', requiresVehicle: true, expiryField: null, requiredFields: ['plate', 'brand', 'model', 'ownerName', 'ownerDocument'] },
    { type: 'DRIVER_LICENSE', requiresVehicle: false, expiryField: 'validTo', requiredFields: ['licenseNumber', 'holderName', 'category', 'validTo'] },
    { type: 'SANITARY_CERTIFICATE', requiresVehicle: true, expiryField: 'validTo', requiredFields: ['certificateNumber', 'plate', 'issuer', 'validTo'] }
];

export function testDocument(overrides: Partial<CarrierDocument> = {}): CarrierDocument {
    return {
        id: 5,
        carrierId: 1,
        vehicleId: 3,
        documentType: 'SOAT',
        status: 'PENDING_REVIEW',
        documentVersion: 1,
        originalFilename: 'soat.pdf',
        contentType: 'application/pdf',
        sizeBytes: 2048,
        expiresAt: '2027-03-31',
        fields: [
            { key: 'plate', value: 'ABC-123', extractedValue: 'ABC-123', correctedValue: null, confidence: 0.97, corrected: false },
            { key: 'insurer', value: 'Rimac', extractedValue: 'Rimac', correctedValue: null, confidence: 0.42, corrected: false },
            { key: 'validTo', value: '2027-03-31', extractedValue: '2027-03-31', correctedValue: null, confidence: 0.9, corrected: false }
        ],
        observations: [
            { code: 'MISSING_FIELD', severity: 'BLOCKING', fieldKey: 'policyNumber', message: "Falta el campo obligatorio 'policyNumber'." }
        ],
        extraction: { engine: 'gemini', model: 'gemini-3.8-flash', durationMs: 1200, error: null },
        decision: null,
        createdAt: '2026-11-29T15:00:00Z',
        updatedAt: '2026-11-29T15:00:01Z',
        ...overrides
    };
}
