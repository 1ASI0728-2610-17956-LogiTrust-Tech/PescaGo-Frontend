import { Component, OnInit } from '@angular/core';
import { DatePipe, NgClass, NgFor, NgIf } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatProgressBar } from '@angular/material/progress-bar';
import { catchError, forkJoin, of } from 'rxjs';
import { DocumentsV2Service, documentErrorMessage } from '../../../../core/services/documents-v2.service';
import { FleetV2Service } from '../../../../core/services/fleet-v2.service';
import { VehicleResource } from '../../../../shared/models/fleet/vehicle-resource.model';
import {
    CarrierDocument,
    DocumentStatus,
    DocumentType,
    DocumentTypeInfo
} from '../../../../shared/models/documents/document.models';
import {
    ACCEPTED_CONTENT_TYPES,
    DOCUMENT_STATUS_COPY,
    MAX_UPLOAD_MB,
    documentTypeLabel,
    isPastDate,
    statusCopy,
    statusExplanation
} from '../../../../shared/models/documents/document-labels';

/** HU-08a — carrier uploads documents and follows their review status. */
@Component({
    selector: 'app-documents',
    standalone: true,
    imports: [
        NgIf,
        NgFor,
        NgClass,
        DatePipe,
        ReactiveFormsModule,
        RouterLink,
        MatButton,
        MatAnchor,
        MatFormField,
        MatLabel,
        MatSelect,
        MatOption,
        MatProgressBar
    ],
    templateUrl: './documents.component.html',
    styleUrl: './documents.component.css'
})
export class DocumentsComponent implements OnInit {
    readonly maxUploadMb = MAX_UPLOAD_MB;
    readonly acceptAttribute = '.pdf,.jpg,.jpeg,.png,' + ACCEPTED_CONTENT_TYPES.join(',');
    readonly statusLegend = (Object.keys(DOCUMENT_STATUS_COPY) as DocumentStatus[])
        .filter((status) => status !== 'UPLOADED')
        .map((status) => ({ status, ...DOCUMENT_STATUS_COPY[status] }));
    readonly typeLabel = documentTypeLabel;
    readonly statusCopy = statusCopy;
    readonly statusExplanation = statusExplanation;
    readonly isPastDate = isPastDate;

    types: DocumentTypeInfo[] = [];
    documents: CarrierDocument[] = [];
    vehicles: VehicleResource[] = [];

    isLoading = true;
    isUploading = false;
    loadError: string | null = null;
    uploadError: string | null = null;
    fileError: string | null = null;
    selectedFile: File | null = null;

    readonly uploadForm: FormGroup;

    constructor(
        private fb: FormBuilder,
        private documentsService: DocumentsV2Service,
        private fleetService: FleetV2Service,
        private route: ActivatedRoute,
        private router: Router
    ) {
        this.uploadForm = this.fb.group({
            documentType: [null as DocumentType | null, Validators.required],
            vehicleId: [null as number | null]
        });
    }

    ngOnInit(): void {
        forkJoin({
            types: this.documentsService.listTypes(),
            documents: this.documentsService.listMine(),
            vehicles: this.fleetService.listVehicles().pipe(catchError(() => of([] as VehicleResource[])))
        }).subscribe({
            next: ({ types, documents, vehicles }) => {
                this.types = types;
                this.documents = documents;
                this.vehicles = vehicles.filter((vehicle) => vehicle.active);
                this.isLoading = false;
                this.applyPrefill();
            },
            error: (error: unknown) => {
                this.isLoading = false;
                this.loadError = documentErrorMessage(error);
            }
        });
    }

    get selectedType(): DocumentTypeInfo | undefined {
        return this.types.find((type) => type.type === this.uploadForm.value.documentType);
    }

    get needsVehicle(): boolean {
        return this.selectedType?.requiresVehicle ?? false;
    }

    onTypeChange(): void {
        if (!this.needsVehicle) {
            this.uploadForm.patchValue({ vehicleId: null });
        }
        this.uploadError = null;
    }

    onFileSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.item(0) ?? null;
        this.fileError = null;
        this.selectedFile = null;
        if (!file) {
            return;
        }
        if (file.type && !ACCEPTED_CONTENT_TYPES.includes(file.type)) {
            this.fileError = 'Solo se aceptan archivos PDF, JPG o PNG.';
            input.value = '';
            return;
        }
        if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
            this.fileError = `El archivo supera los ${MAX_UPLOAD_MB} MB permitidos.`;
            input.value = '';
            return;
        }
        if (file.size === 0) {
            this.fileError = 'El archivo está vacío.';
            input.value = '';
            return;
        }
        this.selectedFile = file;
    }

    canSubmit(): boolean {
        return !this.isUploading
            && this.uploadForm.valid
            && this.selectedFile !== null
            && (!this.needsVehicle || this.uploadForm.value.vehicleId !== null);
    }

    submit(): void {
        if (!this.canSubmit() || !this.selectedFile) {
            return;
        }
        const { documentType, vehicleId } = this.uploadForm.value;
        this.isUploading = true;
        this.uploadError = null;

        this.documentsService.upload(this.selectedFile, documentType, this.needsVehicle ? vehicleId : null).subscribe({
            next: (document) => {
                this.isUploading = false;
                void this.router.navigate(['/carrier/documents', document.id]);
            },
            error: (error: unknown) => {
                this.isUploading = false;
                this.uploadError = documentErrorMessage(error);
            }
        });
    }

    plateFor(vehicleId: number | null): string | null {
        if (vehicleId === null) {
            return null;
        }
        return this.vehicles.find((vehicle) => vehicle.id === vehicleId)?.plate ?? `Vehículo #${vehicleId}`;
    }

    blockingCount(document: CarrierDocument): number {
        return document.observations.filter((observation) => observation.severity === 'BLOCKING').length;
    }

    formatSize(bytes: number): string {
        return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    /** "Subir nueva versión" links come back here with ?type=SOAT&vehicleId=3. */
    private applyPrefill(): void {
        const params = this.route.snapshot.queryParamMap;
        const type = params.get('type') as DocumentType | null;
        if (!type || !this.types.some((info) => info.type === type)) {
            return;
        }
        const vehicleId = Number(params.get('vehicleId'));
        this.uploadForm.patchValue({
            documentType: type,
            vehicleId: Number.isInteger(vehicleId) && vehicleId > 0 ? vehicleId : null
        });
    }
}
