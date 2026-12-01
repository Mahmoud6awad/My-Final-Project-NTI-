import { Component, HostBinding, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LanguageService, TranslatePipe } from './core/language';
import { StoreService } from './core/store.service';
import { ThemeService } from './core/theme.service';
import { FooterComponent } from './shared/footer/footer';
import { NavbarComponent } from './shared/navbar/navbar';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent, TranslatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  constructor(
    readonly store: StoreService,
    readonly language: LanguageService,
    readonly theme: ThemeService
  ) {}

  ngOnInit(): void {
    this.store.settings().subscribe({ error: () => undefined });
  }

  @HostBinding('attr.dir')
  get direction(): string {
    return this.language.current() === 'ar' ? 'rtl' : 'ltr';
  }

  @HostBinding('attr.lang')
  get documentLanguage(): string {
    return this.language.current();
  }
}
