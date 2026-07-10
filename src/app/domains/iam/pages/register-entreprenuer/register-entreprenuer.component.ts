import {Component, ElementRef, ViewChild} from '@angular/core';
import { CommonModule } from '@angular/common';
import {MatButton} from "@angular/material/button";
import {MatFormField, MatInput, MatLabel} from "@angular/material/input";
import {Router} from "@angular/router";
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ApiService} from "../../../../core/services/api.service";

@Component({
  selector: 'app-register-entreprenuer',
  imports: [
    CommonModule,
    MatButton,
    MatFormField,
    MatInput,
    MatLabel,
    ReactiveFormsModule
  ],
  templateUrl: './register-entreprenuer.component.html',
  standalone: true,
  styleUrl: './register-entreprenuer.component.css'
})
export class RegisterEntreprenuerComponent {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  imagePreview: string | null = null;

  registerForm: FormGroup;
  errorMessage: string | null = null;

  constructor(
      private fb: FormBuilder,
      private apiService: ApiService,
      private router: Router
  ) {
    this.registerForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();

      reader.onload = () => {
        this.imagePreview = reader.result as string;
        localStorage.setItem('cachedImage', this.imagePreview);
      };

      reader.readAsDataURL(file);
    }
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      this.errorMessage = null;
      const { name, email, password } = this.registerForm.value;

      const UserCreate = { username: email, email, password, role: 'entrepreneur' };
      const entrepreneur = { name };

      this.apiService.registerEntrepreneur(UserCreate, entrepreneur).subscribe({
        next: () => {
          this.router.navigate(['/sign-in']);
        },
        error: () => {
          this.errorMessage = 'No se pudo completar el registro. Inténtalo de nuevo.';
        }
      });
    }
  }
}
