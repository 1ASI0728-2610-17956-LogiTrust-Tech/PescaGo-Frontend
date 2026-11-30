import { Component, OnInit } from "@angular/core";
import { RouterLink, Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { catchError, of } from "rxjs";
import {ApiService} from "../../../../core/services/api.service";
import { DocumentationStatusService } from "../../../../core/services/documentation-status.service";
import { CarrierDocumentationStatusResource } from "../../../../shared/models/documents/review.models";
import { DOCUMENTATION_STATUS_COPY, StatusCopy } from "../../../../shared/models/documents/document-labels";

@Component({
  selector: "app-search-carriers",
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: "./search-carriers.component.html",
  styleUrl: "./search-carriers.component.css",
  standalone: true,
})
export class SearchCarriersComponent implements OnInit {
  carriersData = [
    {
      id: 1,
      image: "assets/images/truck-1.png",
      name: "Transportes Chamitos",
      description: "Descripción de la empresa",
      districts: ["Distrito 1", "Distrito 2", "Distrito 3"],
      selected: false,
    }
  ];

  filterText: string = "";
  filteredCarriers: any[] = [];
  entrepreneurId: number | null = null;
  loadError = "";

  /** HU-02: documentation status per carrier id (only status, scope and dates are public). */
  documentation: Record<number, CarrierDocumentationStatusResource> = {};
  documentationNotice = "";

  constructor(
    private router: Router,
    private apiService: ApiService,
    private documentationStatusService: DocumentationStatusService
  ) {}

  ngOnInit(): void {
    this.filteredCarriers = [...this.carriersData];

    this.entrepreneurId = parseInt(localStorage.getItem('entrepreneurId') || '0', 10);

    this.apiService.getProcessedCarriers().subscribe({
      next: (carriers) => {
        this.carriersData = carriers;
        this.filteredCarriers = [...this.carriersData];
        this.loadError = "";
        this.loadDocumentationStatus();
      },
      error: () => {
        this.loadError = "No se pudieron cargar las empresas de transporte.";
      },
    });
  }

  documentationCopy(carrierId: number): StatusCopy | null {
    const status = this.documentation[carrierId]?.status;
    return status ? DOCUMENTATION_STATUS_COPY[status] ?? null : null;
  }

  private loadDocumentationStatus(): void {
    const ids = this.carriersData.map((carrier) => carrier.id);
    // The badge is extra information: if the status cannot be loaded, the search still works without it.
    this.documentationStatusService.forCarriers(ids).pipe(catchError(() => of([]))).subscribe((statuses) => {
      this.documentation = {};
      for (const status of statuses) {
        this.documentation[status.carrierId] = status;
      }
      this.documentationNotice = statuses[0]?.notice ?? "";
    });
  }

  filterCarriers(): void {
    if (!this.filterText) {
      this.filteredCarriers = [...this.carriersData];
    } else {
      this.filteredCarriers = this.carriersData.filter((carrier) =>
        carrier.name.toLowerCase().includes(this.filterText.toLowerCase())
      );
    }
  }

  submitRequest(): void {
    const selectedCarriers = this.carriersData.filter(
      (carrier) => carrier.selected
    );
    if (selectedCarriers.length === 0) {
      alert(
        "Por favor, selecciona al menos una empresa de transporte antes de enviar la solicitud."
      );
      return;
    }
    const selectedIds = selectedCarriers.map((carrier) => carrier.id);
    this.router.navigate(["/entrepreneur/create-request"], {
      queryParams: { carrierIds: selectedIds.join(",") },
    });
  }
}
