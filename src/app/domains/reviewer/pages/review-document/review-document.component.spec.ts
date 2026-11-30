import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { DocumentsV2Service } from '../../../../core/services/documents-v2.service';
import { ReviewV2Service } from '../../../../core/services/review-v2.service';
import { CarrierDocument } from '../../../../shared/models/documents/document.models';
import { TEST_DOCUMENT_TYPES, testDocument } from '../../../../shared/models/documents/document-test-data';
import { ReviewDocumentComponent } from './review-document.component';

describe('ReviewDocumentComponent', () => {
    let fixture: ComponentFixture<ReviewDocumentComponent>;
    let component: ReviewDocumentComponent;
    let reviewService: jasmine.SpyObj<ReviewV2Service>;
    let documentsService: jasmine.SpyObj<DocumentsV2Service>;

    async function setup(document: CarrierDocument = testDocument()): Promise<void> {
        reviewService = jasmine.createSpyObj<ReviewV2Service>('ReviewV2Service', ['document', 'decide']);
        reviewService.document.and.returnValue(of({ document, carrierName: 'Transportes Demo', vehiclePlate: 'ABC-123' }));
        documentsService = jasmine.createSpyObj<DocumentsV2Service>('DocumentsV2Service', ['listTypes', 'history', 'downloadFile']);
        documentsService.listTypes.and.returnValue(of(TEST_DOCUMENT_TYPES));
        documentsService.history.and.returnValue(of([
            { action: 'UPLOADED', fromStatus: null, toStatus: 'UPLOADED', actorRole: 'CARRIER', detail: null, occurredAt: '2026-11-29T15:00:00Z' }
        ]));
        documentsService.downloadFile.and.returnValue(of(new Blob(['%PDF-1.7'], { type: 'application/pdf' })));
        spyOn(URL, 'createObjectURL').and.returnValue('blob:review-5');
        spyOn(URL, 'revokeObjectURL');

        await TestBed.configureTestingModule({
            imports: [ReviewDocumentComponent],
            providers: [
                provideRouter([]),
                { provide: ReviewV2Service, useValue: reviewService },
                { provide: DocumentsV2Service, useValue: documentsService },
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: String(document.id) }) } } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ReviewDocumentComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    }

    it('shows the original file next to what the AI read, with the registered plate', async () => {
        await setup();
        const text: string = fixture.nativeElement.textContent;

        expect(text).toContain('Transportes Demo');
        expect(text).toContain('Placa registrada: ABC-123');
        expect(text).toContain('31/03/2027');
        expect(text).toContain('No se leyó');
        expect(text).toContain('Lectura poco segura');
        expect(text).toContain("Falta el campo obligatorio 'policyNumber'.");
        expect(fixture.nativeElement.querySelector('iframe.file-frame')).not.toBeNull();
    });

    it('requires a comment to observe and sends the decision', async () => {
        await setup();
        reviewService.decide.and.returnValue(of(testDocument({
            status: 'OBSERVED', decision: { decision: 'OBSERVED', comment: 'Falta la póliza', decidedAt: '2026-11-30T10:00:00Z' }
        })));
        component.decisionForm.controls.decision.setValue('OBSERVED');

        component.submitDecision();
        expect(reviewService.decide).not.toHaveBeenCalled();
        expect(component.decisionError).toContain('Escribe un comentario');

        component.decisionForm.controls.comment.setValue('Falta la póliza');
        component.submitDecision();
        fixture.detectChanges();

        expect(reviewService.decide).toHaveBeenCalledWith(5, 'OBSERVED', 'Falta la póliza');
        expect(component.decisionMessage).toContain('con observaciones');
        expect(component.canDecide).toBeFalse();
    });

    it('asks for a justification to approve with blocking observations', async () => {
        await setup();
        component.decisionForm.controls.decision.setValue('APPROVED');

        component.submitDecision();

        expect(reviewService.decide).not.toHaveBeenCalled();
        expect(component.decisionError).toContain('explica por qué');
    });

    it('approves a clean document without comment', async () => {
        await setup(testDocument({ observations: [] }));
        reviewService.decide.and.returnValue(of(testDocument({ status: 'APPROVED', observations: [] })));
        component.decisionForm.controls.decision.setValue('APPROVED');

        component.submitDecision();

        expect(reviewService.decide).toHaveBeenCalledWith(5, 'APPROVED', null);
    });

    it('explains a conflict when someone else decided first', async () => {
        await setup(testDocument({ observations: [] }));
        reviewService.decide.and.returnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
        component.decisionForm.controls.decision.setValue('APPROVED');

        component.submitDecision();

        expect(component.decisionError).toContain('ya no está pendiente');
    });

    it('does not offer a decision for documents that are no longer pending', async () => {
        await setup(testDocument({ status: 'APPROVED', decision: { decision: 'APPROVED', comment: null, decidedAt: '2026-11-30T10:00:00Z' } }));

        expect(component.canDecide).toBeFalse();
        expect(fixture.nativeElement.textContent).not.toContain('Registrar decisión');
        expect(fixture.nativeElement.textContent).toContain('Volver a la bandeja');
    });

    it('releases the file URL when leaving', async () => {
        await setup();
        fixture.destroy();

        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:review-5');
    });
});
