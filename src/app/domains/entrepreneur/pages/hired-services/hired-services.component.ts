import { Component, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CommonModule, DatePipe } from "@angular/common";
import { ApiService } from "../../../../core/services/api.service";

@Component({
  selector: "app-hired-services",
  imports: [RouterLink, CommonModule, DatePipe],
  templateUrl: "./hired-services.component.html",
  styleUrl: "./hired-services.component.css",
  standalone: true,
})
export class HiredServicesComponent implements OnInit {
  hiredServices: any[] = [];
  entrepreneurId: number | null = null;
  loadError = "";

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.entrepreneurId = parseInt(
      localStorage.getItem("entrepreneurId") || "0",
      10
    );

    if (this.entrepreneurId) {
      this.apiService
        .getHiredServicesByEntrepreneurId(this.entrepreneurId)
        .subscribe({
          next: (services) => {
            this.hiredServices = services ?? [];
            this.loadError = "";
          },
          error: () => {
            this.hiredServices = [];
            this.loadError = "No se pudieron cargar los servicios contratados.";
          },
        });
    }
  }

  get visibleServices(): any[] {
    return this.hiredServices.filter(
      (service) =>
        service.status === "Confirmado" ||
        service.status === "Pendiente" ||
        service.status === "PENDING_CONFIRMATION"
    );
  }

  isPending(service: any): boolean {
    return (
      service.status === "Pendiente" ||
      service.status === "PENDING_CONFIRMATION"
    );
  }

  statusLabel(service: any): string {
    if (this.isPending(service)) {
      return "Esperando confirmación del transportista";
    }
    if (service.status === "Confirmado") {
      return "Confirmado";
    }
    return service.status;
  }
}
