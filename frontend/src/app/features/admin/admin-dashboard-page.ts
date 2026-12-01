import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AdminService, ProductPayload } from '../../core/admin.service';
import { AuthService } from '../../core/auth.service';
import { TranslatePipe } from '../../core/language';
import { Category, DashboardStats, Order, Product, StoreSettings } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { FALLBACK_PRODUCT_IMAGE } from '../../shared/product-card/product-card';

type AdminTab = 'overview' | 'orders' | 'products' | 'categories' | 'settings' | 'security';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

const TRANSITIONS: Record<string, string[]> = {
  'Pending Confirmation': ['Confirmed', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Delivered'],
  Delivered: [],
  Cancelled: []
};

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, TranslatePipe],
  templateUrl: './admin-dashboard-page.html',
  styleUrl: './admin-dashboard-page.css'
})
export class AdminDashboardPage implements OnInit, OnDestroy {
  readonly activeTab = signal<AdminTab>('overview');
  readonly stats = signal<DashboardStats | null>(null);
  readonly orders = signal<Order[]>([]);
  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploadingImage = signal(false);
  readonly error = signal('');
  readonly successMessage = signal('');

  readonly selectedOrder = signal<Order | null>(null);
  readonly productModalOpen = signal(false);
  readonly editingProductId = signal<string | null>(null);
  readonly editingCategoryId = signal<string | null>(null);
  readonly confirmDialog = signal<ConfirmDialogState | null>(null);
  readonly fallbackImage = FALLBACK_PRODUCT_IMAGE;

  readonly showCurrentPw = signal(false);
  readonly showNewPw = signal(false);
  readonly showConfirmPw = signal(false);

  orderStatusFilter = '';
  orderSearch = '';
  private ordersSub?: Subscription;
  private pollTimer?: number;
  private searchTimer?: number;

  productFormModel: ProductPayload = this.emptyProductDraft();
  categoryFormModel = { name: '', description: '' };
  settingsModel: StoreSettings = {
    storeName: 'Nova Store',
    storePhone: '+201152889375',
    deliveryFee: 0,
    deliveryTime: 'Confirmed by phone',
    deliveryAreas: 'Contact us to confirm delivery availability',
    lowStockThreshold: 5
  };
  passwordFormModel = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  readonly orderStatuses = [
    'Pending Confirmation',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Delivered',
    'Cancelled'
  ];

  constructor(
    readonly auth: AuthService,
    private readonly admin: AdminService,
    readonly store: StoreService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (!this.auth.token()) {
      this.router.navigateByUrl('/login');
      return;
    }

    this.auth.me().subscribe({
      error: res => {
        if (res.status === 401) this.logout();
      }
    });

    this.loadAllData();
    this.pollTimer = window.setInterval(() => this.refreshOrders(false), 20000);
  }

  ngOnDestroy(): void {
    this.ordersSub?.unsubscribe();
    window.clearInterval(this.pollTimer);
    window.clearTimeout(this.searchTimer);
  }

  setTab(tab: AdminTab): void {
    this.activeTab.set(tab);
    this.error.set('');
    this.successMessage.set('');
  }

  loadAllData(): void {
    this.loading.set(true);
    this.loadStats();
    this.refreshOrders(true);
    this.loadCatalog();
    this.loadSettings();
  }

  loadStats(): void {
    this.admin.getDashboardStats().subscribe({
      next: res => this.stats.set(res.stats),
      error: res => this.handleApiError(res)
    });
  }

  refreshOrders(showLoading = true): void {
    if (this.ordersSub && !this.ordersSub.closed) return;
    if (showLoading) this.loading.set(true);
    this.ordersSub = this.admin.listOrders(this.orderStatusFilter, this.orderSearch, 1, 50).subscribe({
      next: res => {
        this.orders.set(res.items);
        if (showLoading) this.loading.set(false);
      },
      error: res => {
        if (showLoading) this.loading.set(false);
        this.handleApiError(res, 'Could not load manager data.');
      }
    });
  }

  onOrderSearchInput(): void {
    window.clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.refreshOrders(false), 280);
  }

  loadCatalog(): void {
    this.store.products('', '', 'newest').subscribe({
      next: res => this.products.set(res.items),
      error: () => undefined
    });
    this.store.categories().subscribe({
      next: res => this.categories.set(res.categories),
      error: () => undefined
    });
  }

  loadSettings(): void {
    this.admin.getSettings().subscribe({
      next: res => {
        this.settingsModel = {
          storeName: res.settings.storeName,
          storePhone: res.settings.storePhone,
          deliveryFee: res.settings.deliveryFee,
          deliveryTime: res.settings.deliveryTime,
          deliveryAreas: res.settings.deliveryAreas,
          lowStockThreshold: res.settings.lowStockThreshold ?? 5
        };
      },
      error: res => this.handleApiError(res)
    });
  }

  // Order Actions
  allowedTransitions(status: string): string[] {
    return TRANSITIONS[status] || [];
  }

  canApprove(order: Order): boolean {
    return order.status === 'Pending Confirmation';
  }

  canCancel(order: Order): boolean {
    return this.allowedTransitions(order.status).includes('Cancelled');
  }

  approveOrder(order: Order): void {
    this.performOrderStatusChange(order, 'Confirmed');
  }

  requestCancelOrder(order: Order): void {
    this.confirmDialog.set({
      title: 'Cancel Order',
      message: `Cancel order ${order.orderNumber} for ${order.customerName}? Reserved stock will be restored.`,
      confirmLabel: 'Cancel Order',
      action: () => this.performOrderStatusChange(order, 'Cancelled')
    });
  }

  onOrderStatusSelect(order: Order, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const nextStatus = select.value;
    if (!nextStatus || nextStatus === order.status) return;
    if (nextStatus === 'Cancelled') {
      select.value = order.status;
      this.requestCancelOrder(order);
      return;
    }
    this.performOrderStatusChange(order, nextStatus, select);
  }

  private performOrderStatusChange(order: Order, status: string, select?: HTMLSelectElement): void {
    this.error.set('');
    this.admin.updateOrderStatus(order._id, status).subscribe({
      next: res => {
        this.orders.update(items => items.map(item => (item._id === res.order._id ? res.order : item)));
        if (this.selectedOrder()?._id === res.order._id) {
          this.selectedOrder.set(res.order);
        }
        this.loadStats();
        this.loadCatalog();
        if (res.notificationError) {
          this.error.set(res.notificationError);
        } else {
          this.store.show(`Order ${res.order.orderNumber} updated.`);
        }
      },
      error: res => {
        if (select) select.value = order.status;
        this.handleApiError(res, 'Could not update order status.');
      }
    });
  }

  retryAcceptanceEmail(order: Order): void {
    this.error.set('');
    this.admin.retryAcceptanceEmail(order._id).subscribe({
      next: res => {
        this.orders.update(items => items.map(item => (item._id === res.order._id ? res.order : item)));
        if (this.selectedOrder()?._id === res.order._id) {
          this.selectedOrder.set(res.order);
        }
        this.store.show('Order notification email sent.');
      },
      error: res => this.handleApiError(res, 'Unable to send the order notification email.')
    });
  }

  openOrderDetails(order: Order): void {
    this.selectedOrder.set(order);
  }

  closeOrderDetails(): void {
    this.selectedOrder.set(null);
  }

  deliveryConfirmations(): Order[] {
    return this.orders().filter(order => Boolean(order.customerDeliveryConfirmedAt));
  }

  // Product Actions
  openAddProductModal(): void {
    this.editingProductId.set(null);
    this.productFormModel = this.emptyProductDraft();
    this.productModalOpen.set(true);
  }

  openEditProductModal(product: Product): void {
    this.editingProductId.set(product._id);
    this.productFormModel = {
      name: product.name,
      description: product.description || '',
      price: product.price,
      quantity: product.quantity,
      image: product.image || '',
      categoryId: typeof product.categoryId === 'string' ? product.categoryId : product.categoryId?._id || '',
      isFeatured: Boolean(product.isFeatured)
    };
    this.productModalOpen.set(true);
  }

  closeProductModal(): void {
    this.productModalOpen.set(false);
    this.editingProductId.set(null);
  }

  onProductImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploadingImage.set(true);
    this.error.set('');
    this.admin.uploadProductImage(file).subscribe({
      next: res => {
        this.productFormModel.image = res.imageUrl;
        this.uploadingImage.set(false);
        this.store.show('Image uploaded.');
        input.value = '';
      },
      error: res => {
        this.uploadingImage.set(false);
        this.handleApiError(res, 'Unable to upload image.');
        input.value = '';
      }
    });
  }

  saveProduct(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.saving()) return;
    this.error.set('');
    this.saving.set(true);

    const id = this.editingProductId();
    const request = id
      ? this.admin.updateProduct(id, this.productFormModel)
      : this.admin.createProduct(this.productFormModel);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeProductModal();
        this.loadCatalog();
        this.loadStats();
        this.store.show(id ? 'Product updated.' : 'Product created.');
      },
      error: res => {
        this.saving.set(false);
        this.handleApiError(res, id ? 'Unable to update product.' : 'Unable to create product.');
      }
    });
  }

  requestDeleteProduct(product: Product): void {
    this.confirmDialog.set({
      title: 'Delete Product',
      message: `Delete "${product.name}" from the catalog?`,
      confirmLabel: 'Delete',
      action: () => {
        this.admin.deleteProduct(product._id).subscribe({
          next: () => {
            this.loadCatalog();
            this.loadStats();
            this.store.show('Product removed.');
          },
          error: res => this.handleApiError(res, 'Unable to remove product.')
        });
      }
    });
  }

  // Category Actions
  editCategory(category: Category): void {
    this.editingCategoryId.set(category._id);
    this.categoryFormModel = {
      name: category.name,
      description: category.description || ''
    };
  }

  cancelEditCategory(): void {
    this.editingCategoryId.set(null);
    this.categoryFormModel = { name: '', description: '' };
  }

  saveCategory(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    const id = this.editingCategoryId();
    const req = id
      ? this.admin.updateCategory(id, this.categoryFormModel)
      : this.admin.createCategory(this.categoryFormModel);

    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.cancelEditCategory();
        this.loadCatalog();
        this.loadStats();
        this.store.show(id ? 'Category updated.' : 'Category created.');
      },
      error: res => {
        this.saving.set(false);
        this.handleApiError(res, 'Unable to save category.');
      }
    });
  }

  requestDeleteCategory(category: Category): void {
    this.confirmDialog.set({
      title: 'Delete Category',
      message: `Delete category "${category.name}"? Categories with active products cannot be deleted.`,
      confirmLabel: 'Delete',
      action: () => {
        this.admin.deleteCategory(category._id).subscribe({
          next: () => {
            this.loadCatalog();
            this.loadStats();
            this.store.show('Category deleted.');
          },
          error: res => this.handleApiError(res, 'Unable to delete category.')
        });
      }
    });
  }

  // Settings
  saveSettings(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.saving()) return;
    this.error.set('');
    this.successMessage.set('');
    this.saving.set(true);

    this.admin.updateSettings(this.settingsModel).subscribe({
      next: res => {
        this.saving.set(false);
        this.store.storeSettings.set(res.settings);
        this.loadStats();
        this.successMessage.set('Store settings updated.');
        this.store.show('Store settings updated.');
      },
      error: res => {
        this.saving.set(false);
        this.handleApiError(res, 'Unable to update store settings.');
      }
    });
  }

  // Change Password
  savePassword(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.saving()) return;
    this.error.set('');
    this.successMessage.set('');

    if (this.passwordFormModel.newPassword !== this.passwordFormModel.confirmPassword) {
      this.error.set('New password and confirmation do not match.');
      return;
    }

    this.saving.set(true);
    this.auth
      .changePassword(
        this.passwordFormModel.currentPassword,
        this.passwordFormModel.newPassword,
        this.passwordFormModel.confirmPassword
      )
      .subscribe({
        next: res => {
          this.saving.set(false);
          this.passwordFormModel = { currentPassword: '', newPassword: '', confirmPassword: '' };
          this.successMessage.set(res.message || 'Password updated successfully.');
          this.store.show('Password updated successfully.');
        },
        error: res => {
          this.saving.set(false);
          this.handleApiError(res, 'Unable to update password.');
        }
      });
  }

  // Confirmation dialog helpers
  confirmAction(): void {
    const dialog = this.confirmDialog();
    this.confirmDialog.set(null);
    dialog?.action();
  }

  cancelConfirmDialog(): void {
    this.confirmDialog.set(null);
  }

  // Chart & UI helpers
  statusBreakdown(): Array<{ label: string; count: number; pct: number }> {
    const s = this.stats();
    if (!s) return [];
    const total = Math.max(1, s.totalOrders);
    const items = [
      { label: 'Pending Confirmation', count: s.pendingOrders },
      { label: 'Confirmed', count: s.confirmedOrders },
      { label: 'Preparing', count: s.preparingOrders ?? 0 },
      { label: 'Out for Delivery', count: s.outForDeliveryOrders ?? 0 },
      { label: 'Delivered', count: s.deliveredOrders },
      { label: 'Cancelled', count: s.cancelledOrders ?? 0 }
    ];
    return items.map(item => ({
      ...item,
      pct: Math.round((item.count / total) * 100)
    }));
  }

  categoryName(product: Product): string {
    return typeof product.categoryId === 'string' ? '' : product.categoryId?.name || '';
  }

  statusBadgeClass(status: string): string {
    if (status === 'Cancelled') return 'ns-badge-danger';
    if (status === 'Confirmed' || status === 'Delivered') return 'ns-badge-success';
    return 'ns-badge-warning';
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  private emptyProductDraft(): ProductPayload {
    return {
      name: '',
      description: '',
      price: 0,
      quantity: 0,
      image: '',
      categoryId: '',
      isFeatured: false
    };
  }

  private handleApiError(res: { status?: number; error?: { message?: string } }, fallback = 'An error occurred.'): void {
    if (res?.status === 401) {
      this.logout();
      return;
    }
    this.error.set(res?.error?.message || fallback);
  }
}
