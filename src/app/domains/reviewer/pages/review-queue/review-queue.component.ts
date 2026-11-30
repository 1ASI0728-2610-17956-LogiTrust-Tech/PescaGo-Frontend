import { Component, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, NgFor, NgIf, PercentPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { AuthV2Service } from '../../../../core/auth/auth-v2.service';
import { SessionService } from '../../../../core/auth/session.service';
import { ReviewV2Service, reviewErrorMessage } from '../../../../core/services/review-v2.service';
import { DocumentStatus } from '../../../../shared/models/documents/document.models';
import { ReviewMetrics, ReviewQueueItem } from '../../../../shared/models/documents/review.models';
import {
    REVIEW_QUEUE_TABS,
    documentTypeLabel,
    statusCopy
} from '../../../../shared/models/documents/document-labels';

/** HU-08b — reviewer queue: oldest pending documents first, with the KPIs the report needs. */
@Component({
    selector: 'app-review-queue',
    standalone: true,
    imports: [NgIf, NgFor, NgClass, DatePipe, DecimalPipe, PercentPipe, RouterLink],
    templateUrl: './review-queue.component.html',
    styleUrl: './review-queue.component.css'
})
export class ReviewQueueComponent implements OnInit {
    readonly tabs = REVIEW_QUEUE_TABS;
    readonly typeLabel = documentTypeLabel;
    readonly statusCopy = statusCopy;
    readonly reviewerName: string;

    status: DocumentStatus = 'PENDING_REVIEW';
    page = 0;
    items: ReviewQueueItem[] = [];
    totalElements = 0;
    totalPages = 0;
    metrics: ReviewMetrics | null = null;

    isLoading = false;
    loadError: string | null = null;

    constructor(
        private reviewService: ReviewV2Service,
        private sessionService: SessionService,
        private router: Router,
        private route: ActivatedRoute,
        authV2Service: AuthV2Service
    ) {
        this.reviewerName = authV2Service.getProfile()?.username ?? 'Revisor';
    }

    ngOnInit(): void {
        const requested = this.route.snapshot.queryParamMap.get('status');
        if (requested && this.tabs.some((tab) => tab.status === requested)) {
            this.status = requested as DocumentStatus;
        }
        this.loadQueue();
        this.loadMetrics();
    }

    selectTab(status: DocumentStatus): void {
        if (status === this.status && !this.loadError) {
            return;
        }
        this.status = status;
        this.page = 0;
        void this.router.navigate([], { relativeTo: this.route, queryParams: { status }, replaceUrl: true });
        this.loadQueue();
    }

    goToPage(page: number): void {
        if (page < 0 || (this.totalPages > 0 && page >= this.totalPages) || this.isLoading) {
            return;
        }
        this.page = page;
        this.loadQueue();
    }

    refresh(): void {
        this.loadQueue();
        this.loadMetrics();
    }

    /** Hours a document has been waiting, to spot the ones about to miss the review target. */
    waitingHours(item: ReviewQueueItem, now: Date = new Date()): number {
        return Math.max(0, Math.floor((now.getTime() - new Date(item.uploadedAt).getTime()) / 3_600_000));
    }

    logout(): void {
        this.sessionService.signOut();
        void this.router.navigate(['/sign-in']);
    }

    private loadQueue(): void {
        this.isLoading = true;
        this.loadError = null;
        this.reviewService.queue(this.status, this.page).subscribe({
            next: (result) => {
                this.items = result.items;
                this.totalElements = result.totalElements;
                this.totalPages = result.totalPages;
                this.isLoading = false;
            },
            error: (error: unknown) => {
                this.items = [];
                this.isLoading = false;
                this.loadError = reviewErrorMessage(error);
            }
        });
    }

    private loadMetrics(): void {
        // KPIs are secondary: if they fail, the queue still works
        this.reviewService.metrics(30).pipe(catchError(() => of(null))).subscribe((metrics) => (this.metrics = metrics));
    }
}
