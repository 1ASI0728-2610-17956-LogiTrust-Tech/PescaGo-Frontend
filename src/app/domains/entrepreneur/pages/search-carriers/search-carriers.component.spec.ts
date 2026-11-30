import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { DocumentationStatusService } from '../../../../core/services/documentation-status.service';
import { SearchCarriersComponent } from './search-carriers.component';

describe('SearchCarriersComponent', () => {
  let component: SearchCarriersComponent;
  let fixture: ComponentFixture<SearchCarriersComponent>;
  let statusService: jasmine.SpyObj<DocumentationStatusService>;

  const NOTICE = 'Revisión documental realizada por PescaGo con apoyo de IA y validada por una persona. No reemplaza una certificación oficial.';

  async function setup(statuses = of([
    { carrierId: 1, status: 'REVIEWED' as const, reviewedDocuments: [], lastReviewedAt: '2026-11-30T10:00:00Z', notice: NOTICE },
    { carrierId: 2, status: 'NO_DOCUMENTS' as const, reviewedDocuments: [], lastReviewedAt: null, notice: NOTICE }
  ])): Promise<void> {
    const apiService = jasmine.createSpyObj<ApiService>('ApiService', ['getProcessedCarriers']);
    apiService.getProcessedCarriers.and.returnValue(of([
      { id: 1, name: 'Transportes Norte', description: 'Frío', districts: [], selected: false },
      { id: 2, name: 'Carga Sur', description: 'Seco', districts: [], selected: false }
    ]));
    statusService = jasmine.createSpyObj<DocumentationStatusService>('DocumentationStatusService', ['forCarriers']);
    statusService.forCarriers.and.returnValue(statuses);

    await TestBed.configureTestingModule({
      imports: [SearchCarriersComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: apiService },
        { provide: DocumentationStatusService, useValue: statusService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SearchCarriersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should create', async () => {
    await setup();
    expect(component).toBeTruthy();
  });

  it('asks for every carrier status in one request and shows the badges with the notice', async () => {
    await setup();
    const text: string = fixture.nativeElement.textContent;

    expect(statusService.forCarriers).toHaveBeenCalledOnceWith([1, 2]);
    expect(text).toContain('Documentación revisada');
    expect(text).toContain('Sin documentación');
    expect(text).toContain('Última revisión: 30/11/2026');
    expect(text).toContain('No reemplaza una certificación oficial.');
  });

  it('keeps the search working when the status cannot be loaded', async () => {
    await setup(throwError(() => new Error('down')));
    const text: string = fixture.nativeElement.textContent;

    expect(text).toContain('Transportes Norte');
    expect(text).not.toContain('Documentación revisada');
    expect(component.loadError).toBe('');
  });

  it('sends the selected carriers to the request form', async () => {
    await setup();
    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigate').and.resolveTo(true);
    component.carriersData[1].selected = true;

    component.submitRequest();

    expect(navigate).toHaveBeenCalledWith(['/entrepreneur/create-request'], { queryParams: { carrierIds: '2' } });
  });
});
