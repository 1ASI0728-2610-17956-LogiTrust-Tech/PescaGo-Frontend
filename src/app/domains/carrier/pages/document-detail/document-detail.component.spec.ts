import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DocumentsV2Service } from '../../../../core/services/documents-v2.service';
import { FleetV2Service } from '../../../../core/services/fleet-v2.service';
import { CarrierDocument } from '../../../../shared/models/documents/document.models';
import { TEST_DOCUMENT_TYPES, testDocument } from '../../../../shared/models/documents/document-test-data';
import { DocumentDetailComponent } from './document-detail.component';

describe('DocumentDetailComponent', () => {
    let fixture: ComponentFixture<DocumentDetailComponent>;
    let component: DocumentDetailComponent;
    let documentsService: jasmine.SpyObj<DocumentsV2Service>;

    async function setup(document: CarrierDocument = testDocument()): Promise<void> {
        documentsService = jasmine.createSpyObj<DocumentsV2Service>('DocumentsV2Service',
            ['get', 'listTypes', 'history', 'correctFields', 'downloadFile']);
        documentsService.get.and.returnValue(of(document));
        documentsService.listTypes.and.returnValue(of(TEST_DOCUMENT_TYPES));
        documentsService.history.and.returnValue(of([
            { action: 'UPLOADED', fromStatus: null, toStatus: 'UPLOADED', actorRole: 'CARRIER', detail: null, occurredAt: '2026-11-29T15:00:00Z' },
            { action: 'EXTRACTION_SUCCEEDED', fromStatus: 'UPLOADED', toStatus: 'PENDING_REVIEW', actorRole: 'SYSTEM', detail: null, occurredAt: '2026-11-29T15:00:01Z' }
        ]));
        const fleetService = jasmine.createSpyObj<FleetV2Service>('FleetV2Service', ['listVehicles']);
        fleetService.listVehicles.and.returnValue(of([]));

        await TestBed.configureTestingModule({
            imports: [DocumentDetailComponent],
            providers: [
                provideNoopAnimations(),
                provideRouter([]),
                { provide: DocumentsV2Service, useValue: documentsService },
                { provide: FleetV2Service, useValue: fleetService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: String(document.id) }) } } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(DocumentDetailComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    it('shows every required field, including the ones the AI could not read', async () => {
        await setup();

        expect(component.rows.map((row) => row.key)).toEqual(['plate', 'policyNumber', 'insurer', 'validFrom', 'validTo']);
        const text: string = fixture.nativeElement.textContent;
        expect(text).toContain('No se leyó');
        expect(text).toContain('Lectura poco segura');
        expect(text).toContain("Falta el campo obligatorio 'policyNumber'.");
        expect(text).toContain('La IA leyó el documento');
    });

    it('sends only the fields the carrier changed', async () => {
        await setup();
        documentsService.correctFields.and.returnValue(of(testDocument()));
        component.fieldsForm.controls['policyNumber'].setValue('POL-777');
        component.fieldsForm.controls['insurer'].setValue('  Rimac  ');

        component.saveCorrections();

        expect(documentsService.correctFields).toHaveBeenCalledWith(5, { policyNumber: 'POL-777' });
        expect(component.saveMessage).toContain('volvió a la bandeja de revisión');
    });

    it('does not call the backend when nothing changed', async () => {
        await setup();

        component.saveCorrections();

        expect(documentsService.correctFields).not.toHaveBeenCalled();
        expect(component.saveError).toContain('No hay cambios');
    });

    it('explains a 409 when the document was decided meanwhile', async () => {
        await setup();
        documentsService.correctFields.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
        component.fieldsForm.controls['policyNumber'].setValue('POL-777');

        component.saveCorrections();

        expect(component.saveError).toContain('ya no se puede modificar');
    });

    it('locks the fields once approved', async () => {
        await setup(testDocument({ status: 'APPROVED', decision: { decision: 'APPROVED', comment: null, decidedAt: '2026-11-30T10:00:00Z' } }));

        expect(component.editable).toBeFalse();
        expect(component.fieldsForm.disabled).toBeTrue();
        expect(fixture.nativeElement.textContent).not.toContain('Guardar correcciones');
    });

    it('shows the reviewer comment when observed', async () => {
        await setup(testDocument({ status: 'OBSERVED', decision: { decision: 'OBSERVED', comment: 'La foto está cortada.', decidedAt: '2026-11-30T10:00:00Z' } }));

        expect(fixture.nativeElement.textContent).toContain('La foto está cortada.');
        expect(component.editable).toBeTrue();
    });

    it('explains an illegible file and offers a new version', async () => {
        await setup(testDocument({
            status: 'ILLEGIBLE', fields: [], observations: [],
            extraction: { engine: 'gemini', model: 'm', durationMs: 900, error: 'El documento no se puede leer: foto borrosa' }
        }));
        const text: string = fixture.nativeElement.textContent;

        expect(text).toContain('foto borrosa');
        expect(text).toContain('Subir nueva versión');
        expect(text).not.toContain('Datos leídos por la IA');
    });

    it('shows dates as dd/mm/aaaa without counting the display format as a correction', async () => {
        await setup();

        expect(component.fieldsForm.controls['validTo'].value).toBe('31/03/2027');
        expect(component.changedFields()).toEqual({});
    });

    it('sends an edited date in the stored yyyy-MM-dd format', async () => {
        await setup();
        documentsService.correctFields.and.returnValue(of(testDocument()));
        component.fieldsForm.controls['validTo'].setValue('1/4/2027');

        component.saveCorrections();

        expect(documentsService.correctFields).toHaveBeenCalledWith(5, { validTo: '2027-04-01' });
    });

    it('says "Venció" for an expiry date in the past', async () => {
        await setup(testDocument({ expiresAt: '2020-05-31' }));

        expect(fixture.nativeElement.textContent).toContain('Venció el 31/05/2020');
    });

    it('does not ask for a sharper photo when the AI service was unavailable', async () => {
        await setup(testDocument({
            status: 'ILLEGIBLE', fields: [], observations: [],
            extraction: {
                engine: 'gemini', model: 'm', durationMs: 900,
                error: 'No se pudo analizar el documento (servicio de IA no disponible). Vuelve a subirlo más tarde. (HTTP 503)'
            }
        }));
        const text: string = fixture.nativeElement.textContent;

        expect(text).toContain('Tu archivo está bien');
        expect(text).not.toContain('foto más nítida');
        expect(text).not.toContain('HTTP 503');
        expect(text).toContain('Volver a subir');
    });

    it('opens the original file in a new tab', async () => {
        await setup();
        documentsService.downloadFile.and.returnValue(of(new Blob(['%PDF'], { type: 'application/pdf' })));
        spyOn(URL, 'createObjectURL').and.returnValue('blob:doc-5');
        spyOn(URL, 'revokeObjectURL');
        const open = spyOn(window, 'open').and.returnValue(null);

        component.viewFile();
        fixture.destroy();

        expect(open).toHaveBeenCalledWith('blob:doc-5', '_blank');
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:doc-5');
    });
});
