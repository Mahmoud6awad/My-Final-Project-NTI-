import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/language';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <section class="ns-section ns-page-enter">
      <div class="ns-container" style="max-width: 620px;">
        <div class="ns-empty">
          <div class="ns-empty-icon">404</div>
          <h1>{{ 'Nothing to see here.' | translate }}</h1>
          <p>{{ 'That page may have moved. Let’s find your way back.' | translate }}</p>
          <a class="btn btn-primary" routerLink="/">{{ 'Back to home' | translate }}</a>
        </div>
      </div>
    </section>
  `
})
export class NotFoundPage {}
