import { Component, OnInit } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CommonModule } from "@angular/common";
import {ApiService} from "../../../../core/services/api.service";

@Component({
  selector: "app-request-status",
  imports: [RouterLink, CommonModule],
  templateUrl: "./request-status.component.html",
  styleUrl: "./request-status.component.css",
  standalone: true,
})
export class RequestStatusComponent implements OnInit {
  requestData: any[] = [];
  entrepreneurId: number | null = null;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    this.entrepreneurId = parseInt(localStorage.getItem('entrepreneurId') || '0', 10);

    if (this.entrepreneurId) {
      this.apiService.getRequestsByEntrepreneurId(this.entrepreneurId).subscribe({
        next: (requests) => {
          this.requestData = requests ?? [];
        },
        error: () => {
          this.requestData = [];
        },
      });
    }
  }

  get visibleRequests(): any[] {
    return this.requestData.filter((request) => request.status !== 'Pagado');
  }
}
