import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';
import { ProductCardComponent } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-favorites-page',
  standalone: true,
  imports: [RouterLink, ProductCardComponent, TranslatePipe],
  templateUrl: './favorites-page.html',
  styleUrl: './favorites-page.css'
})
export class FavoritesPage implements OnInit {
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor(readonly store: StoreService) {}

  ngOnInit(): void {
    this.store.products('', '', 'newest').subscribe({
      next: res => {
        this.products.set(res.items.filter(item => this.store.isFavorite(item._id)));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load products. Make sure the API is running.');
        this.loading.set(false);
      }
    });
  }

  onFavoriteToggled(product: Product): void {
    if (!this.store.isFavorite(product._id)) {
      this.products.update(items => items.filter(item => item._id !== product._id));
    }
  }
}
