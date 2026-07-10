import { Component, Input, Output, EventEmitter, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { finalize, switchMap } from "rxjs";
import { ApiService } from "../../../../core/services/api.service";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  visa: "Visa",
  mastercard: "MasterCard",
  yape: "Yape",
  plin: "Plin",
};

@Component({
  selector: "app-payment-form",
  imports: [CommonModule, FormsModule],
  templateUrl: "./payment-form.component.html",
  styleUrl: "./payment-form.component.css",
  standalone: true,
})
export class PaymentFormComponent implements OnInit {
  @Input() requestId: number | null = null;
  @Input() paymentMethod: string | null = null;
  @Output() closeModal = new EventEmitter<void>();

  holderName = "";
  cardNumber = "";
  expiryDate = "";
  cvv = "";

  phoneNumber = "";
  operationCode = "";

  request: any = null;
  requestLoading = false;
  requestLoadError = "";
  isProcessing = false;
  validationMessage = "";

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    if (this.requestId != null) {
      this.loadRequest();
    }
  }

  get paymentMethodLabel(): string {
    if (!this.paymentMethod) {
      return "";
    }
    return PAYMENT_METHOD_LABELS[this.paymentMethod] ?? this.paymentMethod;
  }

  get isCardMethod(): boolean {
    return this.paymentMethod === "visa" || this.paymentMethod === "mastercard";
  }

  get isWalletMethod(): boolean {
    return this.paymentMethod === "yape" || this.paymentMethod === "plin";
  }

  get canPay(): boolean {
    return (
      !this.requestLoading &&
      !this.requestLoadError &&
      this.request != null &&
      !this.isProcessing
    );
  }

  private loadRequest(): void {
    this.requestLoading = true;
    this.requestLoadError = "";

    this.apiService.getRequestById(this.requestId!).subscribe({
      next: (request) => {
        this.request = request;
        this.requestLoading = false;
      },
      error: () => {
        this.requestLoadError =
          "No se pudo cargar la solicitud. Intente cerrar y volver a abrir el formulario.";
        this.requestLoading = false;
      },
    });
  }

  submitPayment(): void {
    if (!this.canPay) {
      return;
    }

    this.validationMessage = "";
    if (!this.validateForm()) {
      return;
    }

    const receipt = this.buildReceiptPayload();
    const updatedRequest = { ...this.request, status: "Pagado" };
    const hiredService = this.buildHiredServicePayload();

    this.isProcessing = true;

    this.apiService
      .createReceipt(receipt)
      .pipe(
        switchMap(() =>
          this.apiService.editRequestById(this.request.id, updatedRequest)
        ),
        switchMap(() => this.apiService.createHiredService(hiredService)),
        finalize(() => {
          this.isProcessing = false;
        })
      )
      .subscribe({
        next: () => {
          alert("Pago registrado correctamente. Su servicio quedó pendiente de confirmación.");
          this.closeModal.emit();
          this.router.navigate(["/entrepreneur/request-status"]);
        },
        error: () => {
          alert(
            "No se pudo completar el pago. Verifique su conexión e intente nuevamente."
          );
        },
      });
  }

  private validateForm(): boolean {
    if (this.isCardMethod) {
      return this.validateCardForm();
    }
    if (this.isWalletMethod) {
      return this.validateWalletForm();
    }
    this.validationMessage = "Método de pago no reconocido.";
    return false;
  }

  private validateCardForm(): boolean {
    const name = this.holderName.trim();
    const digitsOnly = this.cardNumber.replace(/\D/g, "");
    const cvvDigits = this.cvv.replace(/\D/g, "");

    if (!name) {
      this.validationMessage = "Ingrese el nombre del titular.";
      return false;
    }
    if (digitsOnly.length < 13 || digitsOnly.length > 19) {
      this.validationMessage =
        "El número de tarjeta debe tener entre 13 y 19 dígitos.";
      return false;
    }
    if (!this.expiryDate) {
      this.validationMessage = "Seleccione la fecha de vencimiento.";
      return false;
    }
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      this.validationMessage = "El CVV debe tener 3 o 4 dígitos.";
      return false;
    }
    return true;
  }

  private validateWalletForm(): boolean {
    const phoneDigits = this.phoneNumber.replace(/\D/g, "");

    if (phoneDigits.length !== 9) {
      this.validationMessage = "El número de celular debe tener 9 dígitos.";
      return false;
    }
    if (!this.operationCode.trim()) {
      this.validationMessage = "Ingrese el código de operación.";
      return false;
    }
    return true;
  }

  private buildReceiptPayload(): Record<string, unknown> {
    const paymentDate = new Date().toISOString();

    if (this.isCardMethod) {
      return {
        requestId: this.requestId,
        holderName: this.holderName.trim(),
        cardNumber: this.cardNumber.replace(/\D/g, ""),
        expiryDate: this.expiryDate,
        cvv: this.cvv.replace(/\D/g, ""),
        paymentDate,
      };
    }

    const walletLabel =
      this.paymentMethod === "yape" ? "Yape" : "Plin";
    const walletPrefix =
      this.paymentMethod === "yape" ? "WALLET-YAPE" : "WALLET-PLIN";
    const now = new Date();
    const expiryDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    return {
      requestId: this.requestId,
      holderName: `Pago simulado ${walletLabel}`,
      cardNumber: walletPrefix,
      expiryDate,
      cvv: "NOT_STORED",
      paymentDate,
    };
  }

  private buildHiredServicePayload(): Record<string, unknown> {
    return {
      requestId: this.requestId,
      entrepreneurId: this.request.entrepreneurId,
      entrepreneurName: this.request.entrepreneurName,
      carrierId: this.request.carrierId,
      carrierName: this.request.carrierName,
      packageDescription: this.request.packageDescription,
      pickupDateTime: this.request.pickupDateTime,
      carrierData: {
        vehicleBrand: "",
        plate: "",
        driver: "",
      },
      status: "Pendiente",
      paymentMethod: this.paymentMethod,
    };
  }
}
