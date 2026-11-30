import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, NgClass, NgFor, NgIf, PercentPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatFormField, MatHint, MatInput, MatLabel } from '@angular/material/input';
import { catchError, forkJoin, of } from 'rxjs';
import { DocumentsV2Service, documentErrorMessage } from '../../../../core/services/documents-v2.service';
import { FleetV2Service } from '../../../../core/services/fleet-v2.service';
import { VehicleResource } from '../../../../shared/models/fleet/vehicle-resource.model';
import {
    CarrierDocument,
    DocumentReviewEvent,
    DocumentTypeInfo,
    ExtractedFieldResource
} from '../../../../shared/models/documents/document.models';
import {
    ACTOR_LABELS,
    DATE_FIELDS,
    HISTORY_ACTION_LABELS,
    LOW_CONFIDENCE_THRESHOLD,
    OBSERVATION_SEVERITY_LABELS,
    canCorrect,
    documentTypeLabel,
    fieldLabel,
    isPastDate,
    isServiceUnavailable,
    needsNewVersion,
    statusCopy,
    statusExplanation,
    toDisplayDate,
    toIsoDate
} from '../../../../shared/models/documents/document-labels';

export interface FieldRow {
    key: string;
    label: string;
    field: ExtractedFieldResource | null;
    isDate: boolean;
    lowConfidence: boolean;
}

/** HU-08a/b — what the AI read, the reviewer's feedback, corrections and the audit trail. */
@Component({
    selector: 'app-document-detail',
    standalone: true,
    imports: [
        NgIf,
        NgFor,
        NgClass,
        DatePipe,
        PercentPipe,
        ReactiveFormsModule,
        RouterLink,
        MatButton,
        MatAnchor,
        MatFormField,
        MatLabel,
        MatInput,
        MatHint
    ],
    templateUrl: './document-detail.component.html',
    styleUrl: './document-detail.component.css'
})
export class DocumentDetailComponent implements OnInit, OnDestroy {
    readonly typeLabel = documentTypeLabel;
    readonly statusCopy = statusCopy;
    readonly statusExplanation = statusExplanation;
    readonly isPastDate = isPastDate;
    readonly isServiceUnavailable = isServiceUnavailable;
    readonly severityLabels = OBSERVATION_SEVERITY_LABELS;
    readonly actionLabels = HISTORY_ACTION_LABELS;
    readonly actorLabels = ACTOR_LABELS;

    document: CarrierDocument | null = null;
    typeInfo: DocumentTypeInfo | null = null;
    history: DocumentReviewEvent[] = [];
    vehicles: VehicleResource[] = [];
    rows: FieldRow[] = [];
    fieldsForm = new FormGroup<Record<string, FormControl<string>>>({});

    isLoading = true;
    isSaving = false;
    isOpeningFile = false;
    loadError: string | null = null;
    saveError: string | null = null;
    saveMessage: string | null = null;
    fileError: string | null = null;

    private documentId = 0;
    private objectUrls: string[] = [];

    constructor(
        private route: ActivatedRoute,
        private documentsService: DocumentsV2Service,
        private fleetService: FleetV2Service
    ) {}

    ngOnInit(): void {
        this.documentId = Number(this.route.snapshot.paramMap.get('id'));
        if (!Number.isInteger(this.documentId) || this.documentId <= 0) {
            this.isLoading = false;
            this.loadError = 'El documento solicitado no existe.';
            return;
        }
        forkJoin({
            document: this.documentsService.get(this.documentId),
            types: this.documentsService.listTypes(),
            history: this.documentsService.history(this.documentId).pipe(catchError(() => of([] as DocumentReviewEvent[]))),
            vehicles: this.fleetService.listVehicles(true).pipe(catchError(() => of([] as VehicleResource[])))
        }).subscribe({
            next: ({ document, types, history, vehicles }) => {
                this.vehicles = vehicles;
                this.typeInfo = types.find((type) => type.type === document.documentType) ?? null;
                this.history = history;
                this.setDocument(document);
                this.isLoading = false;
            },
            error: (error: unknown) => {
                this.isLoading = false;
                this.loadError = documentErrorMessage(error);
            }
        });
    }

    ngOnDestroy(): void {
        this.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    }

    get editable(): boolean {
        return this.document !== null && canCorrect(this.document.status);
    }

    get showNewVersion(): boolean {
        return this.document !== null && needsNewVersion(this.document.status);
    }

    get vehiclePlate(): string | null {
        const vehicleId = this.document?.vehicleId;
        if (vehicleId === null || vehicleId === undefined) {
            return null;
        }
        return this.vehicles.find((vehicle) => vehicle.id === vehicleId)?.plate ?? `Vehículo #${vehicleId}`;
    }

    changedFields(): Record<string, string> {
        const changes: Record<string, string> = {};
        for (const row of this.rows) {
            const control = this.fieldsForm.controls[row.key];
            if (!control) {
                continue;
            }
            // Dates are shown as dd/mm/aaaa but stored as yyyy-MM-dd: compare the stored form, so that merely
            // displaying a date never counts as a correction.
            const next = row.isDate ? toIsoDate(control.value) : (control.value ?? '').trim();
            const current = row.isDate ? toIsoDate(row.field?.value) : (row.field?.value ?? '').trim();
            if (next !== current) {
                changes[row.key] = next;
            }
        }
        return changes;
    }

    saveCorrections(): void {
        if (!this.editable || this.isSaving) {
            return;
        }
        const changes = this.changedFields();
        this.saveMessage = null;
        this.saveError = null;
        if (Object.keys(changes).length === 0) {
            this.saveError = 'No hay cambios para guardar.';
            return;
        }
        this.isSaving = true;
        this.documentsService.correctFields(this.documentId, changes).subscribe({
            next: (document) => {
                this.isSaving = false;
                this.setDocument(document);
                this.saveMessage = 'Correcciones guardadas. El documento volvió a la bandeja de revisión.';
                this.reloadHistory();
            },
            error: (error: unknown) => {
                this.isSaving = false;
                this.saveError = documentErrorMessage(error);
            }
        });
    }

    resetForm(): void {
        this.buildForm();
        this.saveError = null;
        this.saveMessage = null;
    }

    viewFile(): void {
        if (this.isOpeningFile) {
            return;
        }
        this.isOpeningFile = true;
        this.fileError = null;
        this.documentsService.downloadFile(this.documentId).subscribe({
            next: (blob) => {
                this.isOpeningFile = false;
                const url = URL.createObjectURL(blob);
                this.objectUrls.push(url);
                window.open(url, '_blank');
            },
            error: (error: unknown) => {
                this.isOpeningFile = false;
                this.fileError = documentErrorMessage(error);
            }
        });
    }

    /** How a stored value is shown to people (dates as dd/mm/aaaa). */
    displayValue(row: FieldRow, value: string | null | undefined): string {
        return row.isDate ? toDisplayDate(value) : (value ?? '');
    }

    observationsFor(key: string): string[] {
        return (this.document?.observations ?? [])
            .filter((observation) => observation.fieldKey === key)
            .map((observation) => observation.message);
    }

    private setDocument(document: CarrierDocument): void {
        this.document = document;
        const keys = this.typeInfo?.requiredFields ?? document.fields.map((field) => field.key);
        this.rows = keys.map((key) => {
            const field = document.fields.find((candidate) => candidate.key === key) ?? null;
            return {
                key,
                label: fieldLabel(key),
                field,
                isDate: DATE_FIELDS.has(key),
                lowConfidence: !!field && !field.corrected && field.value !== null
                    && field.confidence !== null && field.confidence < LOW_CONFIDENCE_THRESHOLD
            };
        });
        this.buildForm();
    }

    private buildForm(): void {
        const controls: Record<string, FormControl<string>> = {};
        for (const row of this.rows) {
            controls[row.key] = new FormControl<string>(this.displayValue(row, row.field?.value), { nonNullable: true });
        }
        this.fieldsForm = new FormGroup(controls);
        if (!this.editable) {
            this.fieldsForm.disable();
        }
    }

    private reloadHistory(): void {
        this.documentsService.history(this.documentId).pipe(catchError(() => of(this.history)))
            .subscribe((history) => (this.history = history));
    }
}
