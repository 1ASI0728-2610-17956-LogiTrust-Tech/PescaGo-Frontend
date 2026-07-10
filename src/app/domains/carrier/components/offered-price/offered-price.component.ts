import {Component, Inject} from '@angular/core';
import { CommonModule } from '@angular/common';
import {MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef} from "@angular/material/dialog";
import {MatButton} from "@angular/material/button";
import {MatFormField, MatInput, MatSuffix} from "@angular/material/input";
import {MatIcon} from "@angular/material/icon";
import {FormsModule} from "@angular/forms";
import {ApiService} from "../../../../core/services/api.service";

@Component({
  selector: 'app-offered-price',
  imports: [
    CommonModule,
    MatDialogContent,
    MatDialogActions,
    MatButton,
    MatInput,
    MatFormField,
    MatIcon,
    MatSuffix,
    FormsModule,
  ],
  templateUrl: './offered-price.component.html',
  standalone: true,
  styleUrl: './offered-price.component.css'
})
export class OfferedPriceComponent {
  price: number = 0;
  request: any;
  errorMessage = "";
  isSubmitting = false;

  constructor(
      private apiService: ApiService,
      public dialogRef: MatDialogRef<OfferedPriceComponent>,
      @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.request = data.request;
  }

  cancel(): void {
    this.dialogRef.close(false);
  }

  submitQuote(): void {
    this.errorMessage = "";

    if (this.price == null || this.price <= 0) {
      this.errorMessage = "Ingresa un precio mayor a 0.";
      return;
    }

    this.isSubmitting = true;
    this.request.price = this.price;
    this.request.status = "Cotizado";

    this.apiService.editRequestById(this.request.id, this.request).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.dialogRef.close(true);
      },
      error: () => {
        this.isSubmitting = false;
        this.errorMessage = "No se pudo enviar la cotización. Inténtalo de nuevo.";
      }
    });
  }
}
