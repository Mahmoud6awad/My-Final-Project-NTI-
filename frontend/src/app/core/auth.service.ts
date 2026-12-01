import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ManagerAccount } from './models';

const API = 'http://localhost:4000/api';
interface LoginResponse {
  token: string;
  manager: ManagerAccount;
}
interface ChangePasswordResponse {
  message: string;
  token: string;
  manager: ManagerAccount;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly token = signal(this.readToken());
  readonly manager = signal<ManagerAccount | null>(null);

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API}/auth/login`, { email, password }).pipe(
      tap(response => {
        this.persistToken(response.token);
        this.manager.set(response.manager);
      })
    );
  }

  me(): Observable<{ manager: ManagerAccount }> {
    return this.http.get<{ manager: ManagerAccount }>(`${API}/auth/me`).pipe(
      tap(response => this.manager.set(response.manager))
    );
  }

  changePassword(currentPassword: string, newPassword: string, confirmPassword: string): Observable<ChangePasswordResponse> {
    return this.http.post<ChangePasswordResponse>(`${API}/auth/change-password`, {
      currentPassword,
      newPassword,
      confirmPassword
    }).pipe(
      tap(response => {
        if (response.token) {
          this.persistToken(response.token);
        }
        if (response.manager) {
          this.manager.set(response.manager);
        }
      })
    );
  }

  logout(): void {
    try {
      localStorage.removeItem('nova-manager-token');
    } catch {
      // Ignore storage failures.
    }
    this.token.set('');
    this.manager.set(null);
  }

  private persistToken(token: string): void {
    try {
      localStorage.setItem('nova-manager-token', token);
    } catch {
      // Ignore storage failures.
    }
    this.token.set(token);
  }

  private readToken(): string {
    try {
      return localStorage.getItem('nova-manager-token') || '';
    } catch {
      return '';
    }
  }
}
