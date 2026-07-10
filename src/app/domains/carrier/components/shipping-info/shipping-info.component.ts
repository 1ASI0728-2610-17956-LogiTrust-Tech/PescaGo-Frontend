import {Component, ElementRef, ViewChild, AfterViewInit, Inject, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import {MatButton} from "@angular/material/button";
import {MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef} from "@angular/material/dialog";
import {MatFormField, MatInput, MatLabel, MatSuffix} from "@angular/material/input";
import {MatIcon} from "@angular/material/icon";
import {ApiService} from "../../../../core/services/api.service";
import {FormsModule} from "@angular/forms";

@Component({
  selector: 'app-shipping-info',
  imports: [
    CommonModule,
    MatButton,
    MatDialogActions,
    MatDialogContent,
    MatFormField,
    MatIcon,
    MatInput,
    MatSuffix,
    MatLabel,
    FormsModule,
  ],
  templateUrl: './shipping-info.component.html',
  styleUrl: './shipping-info.component.css'
})
export class ShippingInfoComponent implements AfterViewInit, OnInit {
  @ViewChild('fileInput1') fileInput1!: ElementRef<HTMLInputElement>;
  @ViewChild('fileInput2') fileInput2!: ElementRef<HTMLInputElement>;

  imagePreview1: string | null = null;
  imagePreview2: string | null = null;
  errorMessage = "";
  isSubmitting = false;

  service: any;

  constructor(
      private apiService: ApiService,
      public dialogRef: MatDialogRef<ShippingInfoComponent>,
      @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.service = data.service;
  }

  ngOnInit(): void {
  }

  ngAfterViewInit(): void {
  }

  triggerFileInput1(): void {
    this.fileInput1?.nativeElement.click();
  }

  triggerFileInput2(): void {
    this.fileInput2?.nativeElement.click();
  }

  onFileSelected1(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();

      reader.onload = () => {
        this.imagePreview1 = reader.result as string;
        localStorage.setItem('cachedImage1', this.imagePreview1);
      };

      reader.readAsDataURL(file);
    }
  }

  onFileSelected2(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();

      reader.onload = () => {
        this.imagePreview2 = reader.result as string;
        localStorage.setItem('cachedImage2', this.imagePreview2);
      };

      reader.readAsDataURL(file);
    }
  }

  closeDialog(): void {
    this.dialogRef.close(false);
  }

  sendShippingInfo(): void {
    this.errorMessage = "";

    if (!this.service?.carrierData?.vehicleBrand?.trim()
        || !this.service?.carrierData?.plate?.trim()
        || !this.service?.carrierData?.driver?.trim()) {
      this.errorMessage = "Completa marca del vehículo, placa y nombre del conductor.";
      return;
    }

    this.isSubmitting = true;
    this.service.status = "Confirmado";

    this.apiService.editServiceById(this.service.id, this.service).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.dialogRef.close(true);
      },
      error: () => {
        this.isSubmitting = false;
        this.service.status = "Pendiente";
        this.errorMessage = "No se pudo confirmar el envío. Inténtalo de nuevo.";
      }
    });
  }
}
