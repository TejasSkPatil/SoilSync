import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { APP_CONSTANTS, AuthStateService, NAV_LINKS } from '../../core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { BrandLogoComponent, LanguageSelectorComponent } from '../../shared';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [LocalizePipe, RouterLink, RouterLinkActive, BrandLogoComponent, LanguageSelectorComponent, TranslatePipe],
  template: `
    <header class="sticky top-0 z-40 border-b border-[#E2E8E0] bg-white/95 backdrop-blur">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        aria-label="{{ 'Main navigation' | localize }}"
      >
        <app-brand-logo
          [appName]="appConstants.appName"
          [subtitle]="appConstants.appSubtitle | localize"
        />

        <!-- Desktop Navigation -->
        <div class="hidden items-center gap-1.5 lg:flex">
          @for (link of navLinks; track link.path) {
            <a
              [routerLink]="link.path"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              [routerLinkActiveOptions]="{ exact: link.exact ?? false }"
              class="rounded-xl px-3.5 py-2 text-sm font-medium text-[#17251B] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
            >
              {{ link.label | localize }}
            </a>
          }
          @if (auth.isAuthenticated()) {
            <a
              routerLink="/dashboard"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              class="rounded-xl px-3.5 py-2 text-sm font-medium text-[#17251B] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
            >
              {{ 'Dashboard' | localize }}
            </a>
            <div class="relative">
              <button
                type="button"
                (click)="profileMenuOpen.set(!profileMenuOpen())"
                class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#17251B] hover:bg-[#F8FAF5]"
              >
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-[#DCFCE7] text-[#166534]">
                  {{ (auth.user()?.displayName || 'F').charAt(0).toUpperCase() }}
                </span>
                <span>{{ auth.user()?.displayName }}</span>
              </button>
              @if (profileMenuOpen()) {
                <div class="absolute right-0 mt-1.5 w-44 rounded-xl border border-[#E2E8E0] bg-white py-1.5 shadow-lg">
                  <a
                    routerLink="/profile"
                    (click)="profileMenuOpen.set(false)"
                    class="block px-4 py-2 text-xs font-medium text-[#17251B] hover:bg-[#F8FAF5]"
                  >
                    {{ 'My Profile' | localize }}
                  </a>
                  <a
                    routerLink="/settings"
                    (click)="profileMenuOpen.set(false)"
                    class="block px-4 py-2 text-xs font-medium text-[#17251B] hover:bg-[#F8FAF5]"
                  >
                    {{ 'Account Settings' | localize }}
                  </a>
                  <button
                    type="button"
                    (click)="signOut()"
                    class="block w-full px-4 py-2 text-left text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                  >
                    {{ 'Sign Out' | localize }}
                  </button>
                </div>
              }
            </div>
          } @else {
            <a
              routerLink="/login"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              class="rounded-xl px-3.5 py-2 text-sm font-medium text-[#166534] transition-colors hover:bg-[#DCFCE7]/60"
            >
              {{ 'nav.login' | t }}
            </a>
          }
          <app-language-selector class="ml-1" />
          <a
            routerLink="/upload"
            class="ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
          >
            {{ 'nav.upload' | t }}
          </a>
        </div>

        <!-- Mobile Menu Button + Language Selector -->
        <div class="flex items-center gap-2 lg:hidden">
          <app-language-selector />
          <button
          type="button"
          class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-[#17251B] hover:bg-[#DCFCE7]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] lg:hidden"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="mobileMenuOpen()"
          aria-label="{{ 'Toggle navigation menu' | localize }}"
        >
          @if (!mobileMenuOpen()) {
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          } @else {
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          }
          </button>
        </div>
      </nav>

      <!-- Mobile Navigation Drawer -->
      @if (mobileMenuOpen()) {
        <div class="border-t border-[#E2E8E0] bg-white px-4 py-3 lg:hidden">
          <div class="flex flex-col gap-1.5">
            @for (link of navLinks; track link.path) {
              <a
                [routerLink]="link.path"
                (click)="closeMobileMenu()"
                routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
                [routerLinkActiveOptions]="{ exact: link.exact ?? false }"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
              >
                {{ link.label | localize }}
              </a>
            }
            @if (auth.isAuthenticated()) {
              <a
                routerLink="/dashboard"
                (click)="closeMobileMenu()"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
              >
                {{ 'Dashboard' | localize }}
              </a>
              <a
                routerLink="/profile"
                (click)="closeMobileMenu()"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
              >
                {{ 'My Profile' | localize }}
              </a>
              <a
                routerLink="/settings"
                (click)="closeMobileMenu()"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
              >
                {{ 'Account Settings' | localize }}
              </a>
              <button
                type="button"
                (click)="signOut(); closeMobileMenu()"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#DC2626]"
              >
                {{ 'Sign Out' | localize }}
              </button>
            } @else {
              <a
                routerLink="/login"
                (click)="closeMobileMenu()"
                class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-[#166534]"
              >
                {{ 'Sign In' | localize }}
              </a>
            }
            <a
              routerLink="/upload"
              (click)="closeMobileMenu()"
              class="mt-1 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white"
            >
              {{ 'Start Analysis' | localize }}
            </a>
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthStateService);
  private readonly router = inject(Router);
  readonly appConstants = APP_CONSTANTS;
  readonly navLinks = NAV_LINKS;
  readonly mobileMenuOpen = signal(false);
  readonly profileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  signOut(): void {
    this.profileMenuOpen.set(false);
    this.auth.logout().subscribe(() => {
      this.router.navigate(['/']);
    });
  }
}
