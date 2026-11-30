import {Component, OnInit} from '@angular/core';
import {Router, RouterLink} from "@angular/router";
import {ApiService} from "../../../../core/services/api.service";
import {AuthV2Service} from "../../../../core/auth/auth-v2.service";
import {MatIcon} from "@angular/material/icon";

@Component({
  selector: 'app-home',
    imports: [
        RouterLink,
        MatIcon
    ],
  templateUrl: './home.component.html',
  standalone: true,
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  userId: number | null = null;
  carrierId: number | null = null;
  carrierName: string | null = null;

  constructor(
      private route:Router,
      private apiService: ApiService,
      private authV2Service: AuthV2Service) {}

  ngOnInit(): void {
    this.userId = parseInt(localStorage.getItem('userId') || '0', 10);
    this.carrierId = parseInt(localStorage.getItem('carrierId') || '0', 10);
    this.carrierName = localStorage.getItem('carrierName');
  }

  logout(){
    this.authV2Service.logoutV2();
    localStorage.clear();
    this.route.navigate(['/sign-in']);
  }
}
