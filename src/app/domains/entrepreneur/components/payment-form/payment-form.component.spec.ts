import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { of, throwError } from "rxjs";
import { PaymentFormComponent } from "./payment-form.component";
import { ApiService } from "../../../../core/services/api.service";

describe("PaymentFormComponent", () => {
  let component: PaymentFormComponent;
  let fixture: ComponentFixture<PaymentFormComponent>;
  let apiService: jasmine.SpyObj<ApiService>;

  const mockRequest = {
    id: 1,
    entrepreneurId: 2,
    entrepreneurName: "Emprendedor",
    carrierId: 3,
    carrierName: "Carrier 1",
    packageDescription: "Pescado",
    pickupDateTime: "2025-05-16T19:35:00",
    price: 150,
    status: "Cotizado",
  };

  beforeEach(async () => {
    apiService = jasmine.createSpyObj("ApiService", [
      "getRequestById",
      "createReceipt",
      "editRequestById",
      "createHiredService",
    ]);
    apiService.getRequestById.and.returnValue(of(mockRequest));
    apiService.createReceipt.and.returnValue(of({}));
    apiService.editRequestById.and.returnValue(of(mockRequest));
    apiService.createHiredService.and.returnValue(of({}));

    await TestBed.configureTestingModule({
      imports: [PaymentFormComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: apiService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentFormComponent);
    component = fixture.componentInstance;
    component.requestId = 1;
    component.paymentMethod = "visa";
    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("should load request on init", () => {
    expect(apiService.getRequestById).toHaveBeenCalledWith(1);
    expect(component.request).toEqual(mockRequest);
  });

  it("should expose readable payment method label", () => {
    component.paymentMethod = "mastercard";
    expect(component.paymentMethodLabel).toBe("MasterCard");
  });

  it("should validate card fields before paying", () => {
    component.request = mockRequest;
    component.requestLoading = false;
    component.submitPayment();
    expect(component.validationMessage).toContain("titular");
    expect(apiService.createReceipt).not.toHaveBeenCalled();
  });

  it("should run payment steps sequentially for card method", () => {
    component.request = mockRequest;
    component.requestLoading = false;
    component.holderName = "Juan Perez";
    component.cardNumber = "4111111111111111";
    component.expiryDate = "2028-06";
    component.cvv = "123";

    spyOn(window, "alert");
    component.submitPayment();

    expect(apiService.createReceipt).toHaveBeenCalled();
    expect(apiService.editRequestById).toHaveBeenCalled();
    expect(apiService.createHiredService).toHaveBeenCalled();
  });

  it("should validate wallet fields for yape", () => {
    component.paymentMethod = "yape";
    component.request = mockRequest;
    component.requestLoading = false;
    component.submitPayment();
    expect(component.validationMessage).toContain("celular");
  });

  it("should build wallet receipt without real card data", () => {
    component.paymentMethod = "plin";
    component.request = mockRequest;
    component.requestLoading = false;
    component.phoneNumber = "987654321";
    component.operationCode = "OP123";

    spyOn(window, "alert");
    component.submitPayment();

    const receiptArg = apiService.createReceipt.calls.mostRecent().args[0];
    expect(receiptArg.holderName).toBe("Pago simulado Plin");
    expect(receiptArg.cardNumber).toBe("WALLET-PLIN");
    expect(receiptArg.cvv).toBe("NOT_STORED");
  });

  it("should show error when request fails to load", () => {
    apiService.getRequestById.and.returnValue(
      throwError(() => new Error("fail"))
    );
    component.ngOnInit();
    expect(component.requestLoadError).not.toBe("");
    expect(component.canPay).toBeFalse();
  });
});
