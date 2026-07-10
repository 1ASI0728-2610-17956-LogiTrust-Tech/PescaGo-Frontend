import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, RouterLink, Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { forkJoin } from "rxjs";
import { ApiService } from "../../../../core/services/api.service";

@Component({
  selector: "app-create-request",
  imports: [RouterLink, CommonModule, FormsModule],
  templateUrl: "./create-request.component.html",
  styleUrl: "./create-request.component.css",
  standalone: true,
})
export class CreateRequestComponent implements OnInit {
  selectedCarriers: any[] = [];
  packageDescription: string = "";
  quantity: number = 0;
  weight: number = 0;
  deliveryDate: string = "";
  weightTotal: number = 0;
  length: number = 0;
  width: number = 0;
  height: number = 0;
  pickupLocation: string = "";
  deliveryLocation: string = "";
  pickupDateTime: string = "";
  isSubmitting = false;
  formError = "";

  userId: number | null = null;
  entrepreneurId: number | null = null;
  entrepreneurName: string | null = null;

  constructor(
      private route: ActivatedRoute,
      private router: Router,
      private apiService: ApiService) {}

  ngOnInit(): void {
    this.userId = parseInt(localStorage.getItem('userId') || '0', 10);
    this.entrepreneurId = parseInt(localStorage.getItem('entrepreneurId') || '0', 10);
    this.entrepreneurName = localStorage.getItem('entrepreneurName');

    this.route.queryParams.subscribe((params) => {
      const carrierIds = params['carrierIds']
          ? params['carrierIds'].split(',').map((id: string) => parseInt(id, 10))
          : [];

      if (carrierIds.length > 0) {
        carrierIds.forEach((id: number) => {
          this.apiService.getCarrierById(id).subscribe({
            next: (carrier) => {
              this.selectedCarriers.push(carrier);
            },
            error: () => {
              this.formError = `No se pudo cargar la empresa de transporte con ID ${id}.`;
            },
          });
        });
      }
    });
  }

  submitRequest(): void {
    this.formError = "";

    if (
        !this.packageDescription ||
        this.quantity <= 0 ||
        this.weightTotal <= 0 ||
        !this.pickupLocation ||
        !this.deliveryLocation ||
        !this.pickupDateTime ||
        this.length <= 0 ||
        this.width <= 0 ||
        this.height <= 0
    ) {
      this.formError = "Por favor, completa todos los campos correctamente.";
      return;
    }

    if (this.selectedCarriers.length === 0) {
      this.formError = "Por favor, selecciona al menos una empresa de transporte.";
      return;
    }

    const requests = this.selectedCarriers.map((carrier) => ({
      entrepreneurId: this.entrepreneurId,
      entrepreneurName: this.entrepreneurName,
      carrierId: carrier.id,
      carrierName: carrier.name,
      packageDescription: this.packageDescription,
      quantity: this.quantity,
      weightTotal: this.weightTotal,
      dimensions: {
        length: this.length,
        width: this.width,
        height: this.height,
      },
      pickupLocation: this.pickupLocation,
      deliveryLocation: this.deliveryLocation,
      pickupDateTime: this.pickupDateTime,
      price: 0,
      status: "Pendiente",
    }));

    this.isSubmitting = true;

    forkJoin(
      requests.map((request) => this.apiService.createRequest(request))
    ).subscribe({
      next: () => {
        this.isSubmitting = false;
        alert("Solicitudes enviadas con éxito. Redirigiendo a Estado de Solicitudes.");
        this.router.navigate(["/entrepreneur/request-status"]);
      },
      error: () => {
        this.isSubmitting = false;
        this.formError = "No se pudieron enviar las solicitudes. Inténtalo de nuevo.";
      },
    });
  }
}
