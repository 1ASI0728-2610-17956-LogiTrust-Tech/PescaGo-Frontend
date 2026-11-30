import { DocumentStatus, DocumentType, DocumentationStatus, ObservationSeverity } from './document.models';

/** Spanish copy for HU-08 screens, in one place so carrier, reviewer and search screens say the same thing. */

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
    SOAT: 'SOAT',
    VEHICLE_REGISTRATION: 'Tarjeta de propiedad',
    DRIVER_LICENSE: 'Licencia de conducir',
    SANITARY_CERTIFICATE: 'Habilitación sanitaria'
};

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusCopy {
    label: string;
    explanation: string;
    tone: StatusTone;
}

export const DOCUMENT_STATUS_COPY: Record<DocumentStatus, StatusCopy> = {
    UPLOADED: {
        label: 'Procesando',
        explanation: 'Recibimos el archivo y lo estamos leyendo.',
        tone: 'neutral'
    },
    PENDING_REVIEW: {
        label: 'En revisión',
        explanation: 'La IA ya leyó el documento. Una persona del equipo de PescaGo lo validará.',
        tone: 'info'
    },
    OBSERVED: {
        label: 'Con observaciones',
        explanation: 'El revisor pidió correcciones. Lee su comentario y corrige los campos indicados.',
        tone: 'warning'
    },
    APPROVED: {
        label: 'Aprobado',
        explanation: 'Un revisor validó el documento.',
        tone: 'success'
    },
    REJECTED: {
        label: 'Rechazado',
        explanation: 'El documento no fue aceptado. Sube una nueva versión correcta.',
        tone: 'danger'
    },
    ILLEGIBLE: {
        label: 'Ilegible',
        explanation: 'No pudimos leer el archivo. Sube una foto más nítida o el PDF original.',
        tone: 'danger'
    },
    EXPIRED: {
        label: 'Vencido',
        explanation: 'El documento ya venció. Sube la versión vigente.',
        tone: 'danger'
    }
};

export const DOCUMENTATION_STATUS_COPY: Record<DocumentationStatus, StatusCopy> = {
    REVIEWED: {
        label: 'Documentación revisada',
        explanation: 'Sus documentos fueron revisados por PescaGo y están vigentes.',
        tone: 'success'
    },
    IN_REVIEW: {
        label: 'Documentación en revisión',
        explanation: 'Subió documentos que todavía se están revisando.',
        tone: 'info'
    },
    WITH_OBSERVATIONS: {
        label: 'Documentación con observaciones',
        explanation: 'Algún documento está observado, rechazado o vencido.',
        tone: 'warning'
    },
    NO_DOCUMENTS: {
        label: 'Sin documentación',
        explanation: 'Todavía no subió documentos para revisión.',
        tone: 'neutral'
    }
};

export const OBSERVATION_SEVERITY_LABELS: Record<ObservationSeverity, string> = {
    BLOCKING: 'Importante',
    WARNING: 'Revisar',
    INFO: 'Informativo'
};

export const FIELD_LABELS: Record<string, string> = {
    plate: 'Placa',
    policyNumber: 'N.° de póliza',
    insurer: 'Aseguradora',
    validFrom: 'Vigente desde',
    validTo: 'Vigente hasta',
    brand: 'Marca',
    model: 'Modelo',
    ownerName: 'Titular',
    ownerDocument: 'DNI o RUC del titular',
    licenseNumber: 'N.° de licencia',
    holderName: 'Titular de la licencia',
    category: 'Categoría',
    certificateNumber: 'N.° de certificado',
    issuer: 'Entidad emisora'
};

export const DATE_FIELDS = new Set(['validFrom', 'validTo']);

export const HISTORY_ACTION_LABELS: Record<string, string> = {
    UPLOADED: 'Documento subido',
    EXTRACTION_SUCCEEDED: 'La IA leyó el documento',
    EXTRACTION_FAILED: 'No se pudo leer el documento',
    FIELDS_CORRECTED: 'Campos corregidos',
    REVIEW_APPROVED: 'Aprobado por el revisor',
    REVIEW_OBSERVED: 'Observado por el revisor',
    REVIEW_REJECTED: 'Rechazado por el revisor'
};

export const ACTOR_LABELS: Record<string, string> = {
    CARRIER: 'Transportista',
    REVIEWER: 'Revisor',
    SYSTEM: 'Sistema'
};

export const LOW_CONFIDENCE_THRESHOLD = 0.7;
export const MAX_UPLOAD_MB = 5;
export const ACCEPTED_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export function fieldLabel(key: string): string {
    return FIELD_LABELS[key] ?? key;
}

export function documentTypeLabel(type: DocumentType | string): string {
    return DOCUMENT_TYPE_LABELS[type as DocumentType] ?? type;
}

export function statusCopy(status: DocumentStatus | string): StatusCopy {
    return DOCUMENT_STATUS_COPY[status as DocumentStatus]
        ?? { label: status, explanation: '', tone: 'neutral' };
}

/** Statuses where the carrier may still edit extracted values (backend rule). */
export function canCorrect(status: DocumentStatus): boolean {
    return status === 'PENDING_REVIEW' || status === 'OBSERVED';
}

/** Statuses where the right move is uploading a new version. */
export function needsNewVersion(status: DocumentStatus): boolean {
    return status === 'ILLEGIBLE' || status === 'REJECTED' || status === 'EXPIRED';
}
