import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthV2Service } from '../../../../core/auth/auth-v2.service';
import { SessionService } from '../../../../core/auth/session.service';

/**
 * HU-08b reviewer landing. Step 6a only provides the protected entry point after the unified login;
 * the queue, file viewer and decision form are added in step 7.
 */
@Component({
    selector: 'app-review-queue',
    standalone: true,
    templateUrl: './review-queue.component.html',
    styleUrl: './review-queue.component.css'
})
export class ReviewQueueComponent {
    readonly reviewerName: string;

    constructor(
        private sessionService: SessionService,
        private router: Router,
        authV2Service: AuthV2Service
    ) {
        this.reviewerName = authV2Service.getProfile()?.username ?? 'Revisor';
    }

    logout(): void {
        this.sessionService.signOut();
        void this.router.navigate(['/sign-in']);
    }
}
