import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LanguageService, TranslatePipe } from '../../core/language';
import { StoreService } from '../../core/store.service';
import { ThemeService } from '../../core/theme.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [FormsModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class NavbarComponent {
  mobileOpen = signal(false);
  searchQuery = '';

  constructor(
    readonly store: StoreService,
    readonly theme: ThemeService,
    readonly language: LanguageService,
    readonly auth: AuthService,
    private readonly router: Router
  ) {}

  submitSearch(): void {
    const query = this.searchQuery.trim();
    this.mobileOpen.set(false);
    this.router.navigate(['/products'], {
      queryParams: query ? { search: query } : {}
    });
  }

  toggleMobile(): void {
    this.mobileOpen.update(open => !open);
  }

  closeMobile(): void {
    this.mobileOpen.set(false);
  }
}
