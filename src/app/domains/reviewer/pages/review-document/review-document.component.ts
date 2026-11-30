import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, NgClass, NgFor, NgIf, PercentPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, forkJoin, of } from 'rxjs';
import { DocumentsV2Service } from '../../../../core/services/documents-v2.service';
import { ReviewV2Service, reviewErrorMessage } from '../../../../core/services/review-v2.service';
import {
    CarrierDocument,
    DocumentReviewEvent,
    DocumentTypeInfo,
    ExtractedFieldResource
} from '../../../../shared/models/documents/document.models';
import { ReviewDecisionType } from '../../../../shared/models/documents/review.models';
import {
    ACCEPTED_CONTENT_TYPES,
    ACTOR_LABELS,
    DATE_FIELDS,
    HISTORY_ACTION_LABELS,
    LOW_CONFIDENCE_THRESHOLD,
    OBSERVATION_SEVERITY_LABELS,
    REVIEW_DECISION_LABELS,
    decisionNeedsComment,
    documentTypeLabel,
    fieldLabel,
    isPastDate,
    statusCopy,
    statusExplanation,
    toDisplayDate
} from '../../../../shared/models/documents/document-labels';

export interface ReviewFieldRow {
    key: string;
    label: string;
    field: ExtractedFieldResource | null;
    displayValue: string;
    extractedDisplayValue: string;
    lowConfidence: boolean;
    observations: string[];
}

/** HU-08b — the reviewer compares the original file with what the AI read, then decides. */
@Component({
    selector: 'app-review-document',
    standalone: true,
    imports: [NgIf, NgFor, NgClass, DatePipe, PercentPipe, ReactiveFormsModule, RouterLink],
    templateUrl: './review-document.component.html',
    styleUrl: './review-document.component.css'
})
export class ReviewDocumentComponent implements OnInit, OnDestroy {
    readonly decisions: ReviewDecisionType[] = ['APPROVED', 'OBSERVED', 'REJECTED'];
    readonly decisionLabels = REVIEW_DECISION_LABELS;
    readonly typeLabel = documentTypeLabel;
    readonly statusCopy = statusCopy;
    readonly statusExplanation = statusExplanation;
    readonly isPastDate = isPastDate;
    readonly severityLabels = OBSERVATION_SEVERITY_LABELS;
    readonly actionLabels = HISTORY_ACTION_LABELS;
    readonly actorLabels = ACTOR_LABELS;

    document: CarrierDocument | null = null;
    carrierName: string | null = null;
    vehiclePlate: string | null = null;
    history: DocumentReviewEvent[] = [];
    rows: ReviewFieldRow[] = [];

    fileUrl: SafeResourceUrl | null = null;
    imageUrl: string | null = null;
    rawFileUrl: string | null = null;
    fileError: string | null = null;
    isLoadingFile = false;

    decisionForm = new FormGroup({
        decision: new FormControl<ReviewDecisionType | null>(null, Validators.required),
        comment: new FormControl<string>('', { nonNullable: true, validators: [Validators.maxLength(1000)] })
    });

    isLoading = true;
    isSubmitting = false;
    loadError: string | null = null;
    decisionError: string | null = null;
    decisionMessage: string | null = null;

    private documentId = 0;
    private typeInfo: DocumentTypeInfo | null = null;
    private objectUrls: string[] = [];

    constructor(
        private route: ActivatedRoute,
        private reviewService: ReviewV2Service,
        private documentsService: DocumentsV2Service,
        private sanitizer: DomSanitizer
    ) {}

    ngOnInit(): void {
        this.documentId = Number(this.route.snapshot.paramMap.get('id'));
        if (!Number.isInteger(this.documentId) || this.documentId <= 0) {
            this.isLoading = false;
            this.loadError = 'El documento solicitado no existe.';
            return;
        }
        forkJoin({
            review: this.reviewService.document(this.documentId),
            types: this.documentsService.listTypes().pipe(catchError(() => of([] as DocumentTypeInfo[]))),
            history: this.documentsService.history(this.documentId).pipe(catchError(() => of([] as DocumentReviewEvent[])))
        }).subscribe({
            next: ({ review, types, history }) => {
                this.carrierName = review.carrierName;
                this.vehiclePlate = review.vehiclePlate;
                this.typeInfo = types.find((type) => type.type === review.document.documentType) ?? null;
                this.history = history;
                this.setDocument(review.document);
                this.isLoading = false;
                this.loadFile();
            },
            error: (error: unknown) => {
                this.isLoading = false;
                this.loadError = reviewErrorMessage(error);
            }
        });
    }

    ngOnDestroy(): void {
        this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    }

    get canDecide(): boolean {
        return this.document?.status === 'PENDING_REVIEW';
    }

    get blockingCount(): number {
        return (this.document?.observations ?? []).filter((observation) => observation.severity === 'BLOCKING').length;
    }

    get selectedDecision(): ReviewDecisionType | null {
        return this.decisionForm.controls.decision.value;
    }

    get commentRequired(): boolean {
        const decision = this.selectedDecision;
        return decision !== null && decisionNeedsComment(decision, this.blockingCount);
    }

    submitDecision(): void {
        if (!this.canDecide || this.isSubmitting) {
            return;
        }
        this.decisionError = null;
        this.decisionMessage = null;
        const decision = this.selectedDecision;
        const comment = this.decisionForm.controls.comment.value.trim();
        if (decision === null) {
            this.decisionError = 'Elige una decisión.';
            return;
        }
        if (this.commentRequired && !comment) {
            this.decisionError = decision === 'APPROVED'
                ? 'Para aprobar con observaciones importantes, explica por qué en el comentario.'
                : 'Escribe un comentario: el transportista lo verá para saber qué corregir.';
            return;
        }
        if (this.decisionForm.controls.comment.invalid) {
            this.decisionError = 'El comentario no puede superar los 1000 caracteres.';
            return;
        }
        this.isSubmitting = true;
        this.reviewService.decide(this.documentId, decision, comment || null).subscribe({
            next: (document) => {
                this.isSubmitting = false;
                this.setDocument(document);
                this.decisionMessage = `Decisión registrada: ${statusCopy(document.status).label.toLowerCase()}.`;
                this.reloadHistory();
            },
            error: (error: unknown) => {
                this.isSubmitting = false;
                this.decisionError = reviewErrorMessage(error);
            }
        });
    }

    openFileInNewTab(): void {
        if (this.rawFileUrl) {
            window.open(this.rawFileUrl, '_blank');
        }
    }

    private setDocument(document: CarrierDocument): void {
        this.document = document;
        const keys = this.typeInfo?.requiredFields ?? document.fields.map((field) => field.key);
        this.rows = keys.map((key) => {
            const field = document.fields.find((candidate) => candidate.key === key) ?? null;
            const isDate = DATE_FIELDS.has(key);
            const show = (value: string | null | undefined) => (isDate ? toDisplayDate(value) : (value ?? ''));
            return {
                key,
                label: fieldLabel(key),
                field,
                displayValue: show(field?.value),
                extractedDisplayValue: show(field?.extractedValue),
                lowConfidence: !!field && !field.corrected && field.value !== null
                    && field.confidence !== null && field.confidence < LOW_CONFIDENCE_THRESHOLD,
                observations: document.observations
                    .filter((observation) => observation.fieldKey === key)
                    .map((observation) => observation.message)
            };
        });
        if (!this.canDecide) {
            this.decisionForm.disable();
        }
    }

    private loadFile(): void {
        const document = this.document;
        if (!document) {
            return;
        }
        this.isLoadingFile = true;
        this.documentsService.downloadFile(this.documentId).subscribe({
            next: (blob) => {
                this.isLoadingFile = false;
                // Only the three types the backend accepts (checked by magic bytes); never let the browser sniff HTML.
                const type = ACCEPTED_CONTENT_TYPES.includes(document.contentType) ? document.contentType : 'application/octet-stream';
                const url = URL.createObjectURL(new Blob([blob], { type }));
                this.objectUrls.push(url);
                this.rawFileUrl = url;
                if (type === 'application/pdf') {
                    // our own blob: URL for a file whose type we just fixed, so it is safe to embed
                    this.fileUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
                } else if (type.startsWith('image/')) {
                    this.imageUrl = url;
                } else {
                    this.fileError = 'No se puede mostrar este archivo aquí.';
                }
            },
            error: () => {
                this.isLoadingFile = false;
                this.fileError = 'No se pudo cargar el archivo original. Puede que el almacenamiento se haya reiniciado.';
            }
        });
    }

    private reloadHistory(): void {
        this.documentsService.history(this.documentId).pipe(catchError(() => of(this.history)))
            .subscribe((history) => (this.history = history));
    }
}
