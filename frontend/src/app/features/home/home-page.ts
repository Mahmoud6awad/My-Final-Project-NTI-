import { Component, HostListener, OnDestroy, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Category, Product } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';
import { FALLBACK_PRODUCT_IMAGE, ProductCardComponent } from '../../shared/product-card/product-card';
import { RevealDirective } from '../../shared/reveal.directive';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, ProductCardComponent, RevealDirective, TranslatePipe],
  templateUrl: './home-page.html',
  styleUrl: './home-page.css'
})
export class HomePage implements OnInit, OnDestroy {
  readonly categories = signal<Category[]>([]);
  readonly featuredProducts = signal<Product[]>([]);
  readonly newArrivals = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly scrollShift = signal(0);
  readonly fallbackImage = FALLBACK_PRODUCT_IMAGE;

  private rafId?: number;

  constructor(readonly store: StoreService) {}

  ngOnInit(): void {
    this.store.categories().subscribe({
      next: res => this.categories.set(res.categories),
      error: () => undefined
    });

    this.store.products('', '', 'newest').subscribe({
      next: res => {
        const all = res.items;
        const featured = all.filter(item => item.isFeatured);
        this.featuredProducts.set((featured.length ? featured : all).slice(0, 4));
        this.newArrivals.set(all.slice(0, 4));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load products. Make sure the API is running.');
        this.loading.set(false);
      }
    });
  }

  ngOnDestroy(): void {
    if (this.rafId !== undefined) {
      cancelAnimationFrame(this.rafId);
    }
  }

  @HostListener('window:scroll')
  onScroll(): void {
    if (this.rafId !== undefined) return;
    this.rafId = requestAnimationFrame(() => {
      this.scrollShift.set(Math.min(48, window.scrollY * 0.08));
      this.rafId = undefined;
    });
  }

  heroSpotlight(): Product | null {
    return this.featuredProducts()[0] || this.newArrivals()[0] || null;
  }
}
