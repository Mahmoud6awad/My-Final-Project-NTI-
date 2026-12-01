import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { TranslatePipe } from '../../core/language';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink, TranslatePipe],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css'
})
export class LoginPage implements OnInit {
  readonly loading = signal(false);
  readonly error = signal('');
  readonly showPassword = signal(false);

  email = '';
  password = '';

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    if (this.auth.token()) {
      this.router.navigateByUrl('/admin');
    }
  }

  togglePassword(): void {
    this.showPassword.update(visible => !visible);
  }

  submit(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.loading()) return;
    this.error.set('');
    this.loading.set(true);

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.password = '';
        this.loading.set(false);
        this.router.navigateByUrl('/admin');
      },
      error: res => {
        this.error.set(res.error?.message || 'Unable to sign in.');
        this.loading.set(false);
      }
    });
  }
}
