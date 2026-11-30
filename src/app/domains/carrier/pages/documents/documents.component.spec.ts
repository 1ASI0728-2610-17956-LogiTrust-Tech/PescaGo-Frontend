import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DocumentsV2Service } from '../../../../core/services/documents-v2.service';
import { FleetV2Service } from '../../../../core/services/fleet-v2.service';
import { VehicleAvailabilityStatus } from '../../../../shared/models/fleet/vehicle-availability-status.enum';
import { VehicleType } from '../../../../shared/models/fleet/vehicle-type.enum';
import { VehicleResource } from '../../../../shared/models/fleet/vehicle-resource.model';
import { TEST_DOCUMENT_TYPES, testDocument } from '../../../../shared/models/documents/document-test-data';
import { DocumentsComponent } from './documents.component';

describe('DocumentsComponent', () => {
    let fixture: ComponentFixture<DocumentsComponent>;
    let component: DocumentsComponent;
    let documentsService: jasmine.SpyObj<DocumentsV2Service>;
    let fleetService: jasmine.SpyObj<FleetV2Service>;
    let router: Router;

    const vehicle = (id: number, plate: string, active = true): VehicleResource => ({
        id, plate, vehicleType: VehicleType.TRUCK, maxWeightKg: 1000, maxVolumeM3: null, refrigerated: true,
        availabilityStatus: VehicleAvailabilityStatus.AVAILABLE, active
    });

    async function setup(options: { vehicles?: VehicleResource[]; query?: Record<string, string> } = {}): Promise<void> {
        documentsService = jasmine.createSpyObj<DocumentsV2Service>('DocumentsV2Service', ['listTypes', 'listMine', 'upload']);
        fleetService = jasmine.createSpyObj<FleetV2Service>('FleetV2Service', ['listVehicles']);
        documentsService.listTypes.and.returnValue(of(TEST_DOCUMENT_TYPES));
        documentsService.listMine.and.returnValue(of([
            testDocument(),
            testDocument({ id: 6, documentType: 'DRIVER_LICENSE', vehicleId: null, status: 'OBSERVED', observations: [] })
        ]));
        fleetService.listVehicles.and.returnValue(of(options.vehicles ?? [vehicle(3, 'ABC-123'), vehicle(4, 'OLD-999', false)]));

        await TestBed.configureTestingModule({
            imports: [DocumentsComponent],
            providers: [
                provideNoopAnimations(),
                provideRouter([]),
                { provide: DocumentsV2Service, useValue: documentsService },
                { provide: FleetV2Service, useValue: fleetService },
                {
                    provide: ActivatedRoute,
                    useValue: { snapshot: { queryParamMap: convertToParamMap(options.query ?? {}) } }
                }
            ]
        }).compileComponents();

        router = TestBed.inject(Router);
        spyOn(router, 'navigate').and.resolveTo(true);
        fixture = TestBed.createComponent(DocumentsComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    function pickFile(file: File): void {
        const input: HTMLInputElement = fixture.nativeElement.querySelector('#document-file');
        Object.defineProperty(input, 'files', { value: { item: () => file, length: 1 }, configurable: true });
        input.dispatchEvent(new Event('change'));
        fixture.detectChanges();
    }

    const pdf = (size = 10) => new File([new Uint8Array(size)], 'soat.pdf', { type: 'application/pdf' });

    it('lists documents with their status in plain Spanish', async () => {
        await setup();
        const text: string = fixture.nativeElement.textContent;

        expect(text).toContain('SOAT');
        expect(text).toContain('ABC-123');
        expect(text).toContain('En revisión');
        expect(text).toContain('Licencia de conducir');
        expect(text).toContain('Con observaciones');
        expect(text).toContain('1 observación(es) importante(s)');
    });

    it('offers only active vehicles', async () => {
        await setup();

        expect(component.vehicles.map((v) => v.plate)).toEqual(['ABC-123']);
    });

    it('requires a vehicle for SOAT but not for the driver license', async () => {
        await setup();
        pickFile(pdf());

        component.uploadForm.patchValue({ documentType: 'SOAT' });
        component.onTypeChange();
        expect(component.needsVehicle).toBeTrue();
        expect(component.canSubmit()).toBeFalse();

        component.uploadForm.patchValue({ vehicleId: 3 });
        expect(component.canSubmit()).toBeTrue();

        component.uploadForm.patchValue({ documentType: 'DRIVER_LICENSE' });
        component.onTypeChange();
        expect(component.uploadForm.value.vehicleId).toBeNull();
        expect(component.canSubmit()).toBeTrue();
    });

    it('warns when a vehicle is needed and the fleet is empty', async () => {
        await setup({ vehicles: [] });
        component.uploadForm.patchValue({ documentType: 'SOAT' });
        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain('Registra uno en Mi flota');
    });

    it('rejects files over 5 MB and wrong types before uploading', async () => {
        await setup();

        pickFile(pdf(5 * 1024 * 1024 + 1));
        expect(component.fileError).toContain('5 MB');
        expect(component.selectedFile).toBeNull();

        pickFile(new File(['x'], 'virus.exe', { type: 'application/x-msdownload' }));
        expect(component.fileError).toContain('PDF, JPG o PNG');
    });

    it('uploads and opens the new document', async () => {
        await setup();
        documentsService.upload.and.returnValue(of(testDocument({ id: 42 })));
        pickFile(pdf());
        component.uploadForm.patchValue({ documentType: 'SOAT', vehicleId: 3 });

        component.submit();

        expect(documentsService.upload).toHaveBeenCalledWith(jasmine.any(File), 'SOAT', 3);
        expect(router.navigate).toHaveBeenCalledWith(['/carrier/documents', 42]);
    });

    it('shows the backend reason when the upload fails', async () => {
        await setup();
        documentsService.upload.and.returnValue(throwError(() => new HttpErrorResponse({ status: 415 })));
        pickFile(pdf());
        component.uploadForm.patchValue({ documentType: 'DRIVER_LICENSE' });

        component.submit();
        fixture.detectChanges();

        expect(fixture.nativeElement.textContent).toContain('Solo se aceptan archivos PDF, JPG o PNG.');
        expect(component.isUploading).toBeFalse();
    });

    it('prefills the form when coming from "Subir nueva versión"', async () => {
        await setup({ query: { type: 'SOAT', vehicleId: '3' } });

        expect(component.uploadForm.value).toEqual({ documentType: 'SOAT', vehicleId: 3 });
    });

    it('shows an error when documents cannot be loaded', async () => {
        documentsService = jasmine.createSpyObj<DocumentsV2Service>('DocumentsV2Service', ['listTypes', 'listMine', 'upload']);
        await setup();
        documentsService.listMine.and.returnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

        component.ngOnInit();
        fixture.detectChanges();

        expect(component.loadError).toContain('conexión');
    });
});
