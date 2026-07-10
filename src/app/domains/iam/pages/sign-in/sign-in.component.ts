import { Component } from '@angular/core';
import { CommonModule, NgOptimizedImage } from "@angular/common";
import {MatFormField, MatInput, MatLabel, MatSuffix} from "@angular/material/input";
import {MatButton} from "@angular/material/button";
import {MatIcon} from "@angular/material/icon";
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ApiService} from "../../../../core/services/api.service";
import { Router } from '@angular/router';


@Component({
  selector: 'app-sign-in',
  imports: [
    CommonModule,
    NgOptimizedImage,
    MatFormField,
    MatButton,
    MatLabel,
    MatInput,
    MatIcon,
    MatSuffix,
    ReactiveFormsModule
  ],
  templateUrl: './sign-in.component.html',
  standalone: true,
  styleUrl: './sign-in.component.css'
})

export class SignInComponent {
  loginForm: FormGroup;
  errorMessage: string | null = null;

  constructor(
      private fb: FormBuilder,
      private apiService: ApiService,
      private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.loginForm.valid) {
      this.errorMessage = null;
      const { email, password } = this.loginForm.value;
      this.apiService.authenticateUser(email, password).subscribe({
        next: (user) => {
            if (user.role === 'carrier') {
              this.apiService.getCarrierByUserId(user.id).subscribe({
                next: (carrier) => {
                  localStorage.setItem('userId', String(user.id));
                  localStorage.setItem('carrierId', String(carrier.id));
                  localStorage.setItem('role', user.role);
                  localStorage.setItem('carrierName', carrier.name);
                  this.router.navigate(['/carrier/home']);
                },
                error: () => {
                  this.errorMessage = 'No se encontró el perfil de transportista asociado a este usuario.';
                }
              });

            } else if (user.role === 'entrepreneur') {
              this.apiService.getEntrepreneurById(user.id).subscribe({
                next: (entrepreneur) => {
                  localStorage.setItem('userId', String(user.id));
                  localStorage.setItem('entrepreneurId', String(entrepreneur.id));
                  localStorage.setItem('role', user.role);
                  localStorage.setItem('entrepreneurName', entrepreneur.name);

                  this.router.navigate(['/entrepreneur/home']);
                },
                error: () => {
                  this.errorMessage = 'No se encontró el perfil de empresario asociado a este usuario.';
                }
              });
            } else {
              this.errorMessage = 'Rol de usuario no reconocido.';
            }
        },
        error: () => {
          this.errorMessage = 'No se pudo iniciar sesión. Verifica tus credenciales e inténtalo de nuevo.';
        }
      });
    }
  }

}
