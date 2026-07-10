import {Component, OnInit} from '@angular/core';
import {NgForOf, NgIf} from "@angular/common";
import {RouterLink} from "@angular/router";
import {MatIcon} from "@angular/material/icon";
import {PacketDetailsComponent} from "../../components/packet-details/packet-details.component";
import {MatDialog} from "@angular/material/dialog";
import {ShippingInfoComponent} from "../../components/shipping-info/shipping-info.component";
import {ApiService} from "../../../../core/services/api.service";

@Component({
  selector: 'app-confirmed-services',
  imports: [
    NgForOf,
    NgIf,
    RouterLink,
    MatIcon
  ],
  templateUrl: './confirmed-services.component.html',
  standalone: true,
  styleUrl: './confirmed-services.component.css'
})
export class ConfirmedServicesComponent implements OnInit {
  hiredServices: any[] = [];
  requestData: any[] = [];
  carrierId: number | null = null;
  loadError = "";

  constructor(private dialog: MatDialog,private apiService: ApiService) {
  }

  getRequestForHiredService(hiredService: any): any {
    return this.requestData.find(request => request.id === hiredService.requestId);
  }

  get pendingServices(): any[] {
    return this.hiredServices.filter((service) => service.status === 'Pendiente');
  }

  get confirmedServices(): any[] {
    return this.hiredServices.filter((service) => service.status === 'Confirmado');
  }

  ngOnInit(): void {
    this.carrierId = parseInt(localStorage.getItem('carrierId') || '0', 10);
    this.loadData();
  }

  loadData(): void {
    if (!this.carrierId) {
      this.hiredServices = [];
      this.requestData = [];
      return;
    }

    this.apiService.getHiredServicesByCarrierId(this.carrierId).subscribe({
      next: (services) => {
        this.hiredServices = services ?? [];
        this.loadError = "";
      },
      error: () => {
        this.hiredServices = [];
        this.loadError = "No se pudieron cargar los servicios.";
      },
    });

    this.apiService.getRequestsByCarrierId(this.carrierId).subscribe({
      next: (requests) => {
        this.requestData = requests ?? [];
      },
      error: () => {
        this.requestData = [];
      },
    });
  }

  openPacketDetails(request:any): void {
    if (!request) {
      return;
    }
    this.dialog.open(PacketDetailsComponent, {
      data: {request},
      panelClass: 'carrier-packet-details-dialog-container',
    });
  }

  openShippingInfo(service:any): void {
    const dialogRef = this.dialog.open(ShippingInfoComponent, {
      data: {service},
      panelClass: 'carrier-shipping-info-dialog-container',
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.loadData();
      }
    });
  }
}
