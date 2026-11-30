import { Component } from '@angular/core';
import { CommonModule, NgOptimizedImage } from "@angular/common";
import {MatFormField, MatInput, MatLabel, MatSuffix} from "@angular/material/input";
import {MatButton} from "@angular/material/button";
import {MatIcon} from "@angular/material/icon";
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService, SignInError, SignInErrorCode } from '../../../../core/auth/session.service';

const ERROR_MESSAGES: Record<SignInErrorCode, string> = {
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.',
  MISSING_PROFILE: 'Tu usuario no tiene un perfil de transportista o empresario asociado.',
  UNSUPPORTED_ROLE: 'Tu tipo de usuario todavía no tiene acceso a la plataforma web.',
  UNKNOWN: 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.'
};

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
  isSubmitting = false;

  constructor(
      private fb: FormBuilder,
      private sessionService: SessionService,
      private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isSubmitting) {
      return;
    }
    this.errorMessage = null;
    this.isSubmitting = true;
    const { email, password } = this.loginForm.value;

    this.sessionService.signIn(email, password).subscribe({
      next: ({ homePath }) => {
        this.isSubmitting = false;
        void this.router.navigate([homePath]);
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        const code = error instanceof SignInError ? error.code : 'UNKNOWN';
        this.errorMessage = ERROR_MESSAGES[code];
      }
    });
  }

}
