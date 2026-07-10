import {Component, OnInit} from '@angular/core';
import {NgForOf, NgIf} from "@angular/common";
import {RouterLink} from "@angular/router";
import {MatDialog} from "@angular/material/dialog";
import {PacketDetailsComponent} from "../../components/packet-details/packet-details.component";
import {OfferedPriceComponent} from "../../components/offered-price/offered-price.component";
import {ApiService} from "../../../../core/services/api.service";

@Component({
  selector: 'app-requests',
  imports: [
    NgForOf,
    NgIf,
    RouterLink
  ],
  templateUrl: './requests.component.html',
  standalone: true,
  styleUrl: './requests.component.css'
})
export class RequestsComponent implements OnInit {
  requestData: any[] = [];
  carrierId: number | null = null;
  loadError = "";

  constructor(private dialog: MatDialog, private apiService: ApiService) {}

  ngOnInit(): void {
    this.carrierId = parseInt(localStorage.getItem('carrierId') || '0', 10);
    this.loadRequests();
  }

  loadRequests(): void {
    if (!this.carrierId) {
      this.requestData = [];
      return;
    }

    this.apiService.getRequestsByCarrierId(this.carrierId).subscribe({
      next: (requests) => {
        this.requestData = requests ?? [];
        this.loadError = "";
      },
      error: () => {
        this.requestData = [];
        this.loadError = "No se pudieron cargar las solicitudes.";
      }
    });
  }

  openPacketDetails(request:any): void {
    this.dialog.open(PacketDetailsComponent, {
      data: {request},
      panelClass: 'carrier-packet-details-dialog-container',
    });
  }

  openOfferedPrice(request:any): void {
    const dialogRef = this.dialog.open(OfferedPriceComponent, {
      data: {request},
      panelClass: 'carrier-offered-price-dialog-container',
    });

    dialogRef.afterClosed().subscribe((quoted) => {
      if (quoted) {
        this.loadRequests();
      }
    });
  }
}
