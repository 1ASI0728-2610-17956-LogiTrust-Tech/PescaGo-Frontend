import { Routes } from "@angular/router";
import { HomeComponent as EntrepreneurHomeComponent } from "./domains/entrepreneur/pages/home/home.component";
import { HomeComponent as CarrierHomeComponent } from "./domains/carrier/pages/home/home.component";
import { SearchCarriersComponent } from "./domains/entrepreneur/pages/search-carriers/search-carriers.component";
import { RequestStatusComponent } from "./domains/entrepreneur/pages/request-status/request-status.component";
import { HiredServicesComponent } from "./domains/entrepreneur/pages/hired-services/hired-services.component";
import { CreateRequestComponent } from "./domains/entrepreneur/pages/create-request/create-request.component";
import { SignInComponent } from "./domains/iam/pages/sign-in/sign-in.component";
import { SignUpComponent } from "./domains/iam/pages/sign-up/sign-up.component";
import { PaymentGatewayComponent } from "./domains/entrepreneur/pages/payment-gateway/payment-gateway.component";
import {RegisterCarrierComponent} from "./domains/iam/pages/register-carrier/register-carrier.component";
import {RegisterEntreprenuerComponent} from "./domains/iam/pages/register-entreprenuer/register-entreprenuer.component";
import {ConfirmedServicesComponent} from "./domains/carrier/pages/confirmed-services/confirmed-services.component";
import {RequestsComponent} from "./domains/carrier/pages/requests/requests.component";
import {PacketDetailsComponent} from "./domains/carrier/components/packet-details/packet-details.component";
import {FleetComponent} from "./domains/carrier/pages/fleet/fleet.component";
import {authV2Guard} from "./core/auth/auth-v2.guard";
import {carrierRoleGuard} from "./core/auth/carrier-role.guard";
import { reviewerRoleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  { path: "", redirectTo: "sign-in", pathMatch: "full" }, // Redirige a Home por defecto

  { path: "sign-in", component: SignInComponent },
  { path: "sign-in-v2", redirectTo: "sign-in", pathMatch: "full" }, // login v2 is now the main login
  { path: "sign-up", component: SignUpComponent },
  { path: "register-carrier", component:RegisterCarrierComponent },
  { path: "register-entrepreneur", component: RegisterEntreprenuerComponent },

  { path: "entrepreneur/home", component: EntrepreneurHomeComponent },
  { path: "entrepreneur/search-carriers", component: SearchCarriersComponent },
  { path: "entrepreneur/request-status", component: RequestStatusComponent },
  { path: "entrepreneur/hired-services", component: HiredServicesComponent },
  { path: "entrepreneur/create-request", component: CreateRequestComponent },
  { path: "entrepreneur/payment-gateway/:id", component: PaymentGatewayComponent },

  { path: "carrier/home", component: CarrierHomeComponent },
  {
    path: "carrier/fleet",
    component: FleetComponent,
    canActivate: [authV2Guard, carrierRoleGuard]
  },
  {
    path: "carrier/documents",
    loadComponent: () => import("./domains/carrier/pages/documents/documents.component").then((m) => m.DocumentsComponent),
    canActivate: [authV2Guard, carrierRoleGuard]
  },
  {
    path: "carrier/documents/:id",
    loadComponent: () => import("./domains/carrier/pages/document-detail/document-detail.component").then((m) => m.DocumentDetailComponent),
    canActivate: [authV2Guard, carrierRoleGuard]
  },
  { path: "carrier/confirmed-services", component: ConfirmedServicesComponent },
  { path: "carrier/requests", component: RequestsComponent },
  { path: "carrier/packet-details", component: PacketDetailsComponent },

  {
    path: "reviewer/documents",
    loadComponent: () => import("./domains/reviewer/pages/review-queue/review-queue.component").then((m) => m.ReviewQueueComponent),
    canActivate: [authV2Guard, reviewerRoleGuard]
  },
  {
    path: "reviewer/documents/:id",
    loadComponent: () => import("./domains/reviewer/pages/review-document/review-document.component").then((m) => m.ReviewDocumentComponent),
    canActivate: [authV2Guard, reviewerRoleGuard]
  },

];
