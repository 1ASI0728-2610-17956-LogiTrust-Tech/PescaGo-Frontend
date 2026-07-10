import { Component, OnInit } from "@angular/core";
import { RouterLink, Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {ApiService} from "../../../../core/services/api.service";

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

  constructor(private router: Router,private apiService: ApiService) {}

  ngOnInit(): void {
    this.filteredCarriers = [...this.carriersData];

    this.entrepreneurId = parseInt(localStorage.getItem('entrepreneurId') || '0', 10);

    this.apiService.getProcessedCarriers().subscribe({
      next: (carriers) => {
        this.carriersData = carriers;
        this.filteredCarriers = [...this.carriersData];
        this.loadError = "";
      },
      error: () => {
        this.loadError = "No se pudieron cargar las empresas de transporte.";
      },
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
