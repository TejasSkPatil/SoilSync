import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_CONSTANTS, NAV_LINKS } from '../../core';
import { BrandLogoComponent } from '../../shared';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, BrandLogoComponent],
  template: `
    <header class="sticky top-0 z-40 border-b border-[#E2E8E0] bg-white/95 backdrop-blur">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        <app-brand-logo
          [appName]="appConstants.appName"
          [subtitle]="appConstants.appSubtitle"
        />

        <!-- Desktop Navigation -->
        <div class="hidden items-center gap-1.5 md:flex">
          @for (link of navLinks; track link.path) {
            @if (link.path.includes('#')) {
              <a
                routerLink="/"
                fragment="how-it-works"
                class="rounded-xl px-3.5 py-2 text-sm font-medium text-[#17251B] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
              >
                {{ link.label }}
              </a>
            } @else {
              <a
                [routerLink]="link.path"
                routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
                [routerLinkActiveOptions]="{ exact: link.exact ?? false }"
                class="rounded-xl px-3.5 py-2 text-sm font-medium text-[#17251B] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
              >
                {{ link.label }}
              </a>
            }
          }
          <a
            routerLink="/upload"
            class="ml-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
          >
            Start Analysis
          </a>
        </div>

        <!-- Mobile Menu Button -->
        <button
          type="button"
          class="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl p-2 text-[#17251B] hover:bg-[#DCFCE7]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] md:hidden"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="mobileMenuOpen()"
          aria-label="Toggle navigation menu"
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
      </nav>

      <!-- Mobile Navigation Drawer -->
      @if (mobileMenuOpen()) {
        <div class="border-t border-[#E2E8E0] bg-white px-4 py-3 md:hidden">
          <div class="flex flex-col gap-1.5">
            @for (link of navLinks; track link.path) {
              @if (link.path.includes('#')) {
                <a
                  routerLink="/"
                  fragment="how-it-works"
                  (click)="closeMobileMenu()"
                  class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
                >
                  {{ link.label }}
                </a>
              } @else {
                <a
                  [routerLink]="link.path"
                  (click)="closeMobileMenu()"
                  routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
                  [routerLinkActiveOptions]="{ exact: link.exact ?? false }"
                  class="min-h-[44px] flex items-center rounded-xl px-3 py-2.5 text-sm font-medium text-[#17251B]"
                >
                  {{ link.label }}
                </a>
              }
            }
            <a
              routerLink="/upload"
              (click)="closeMobileMenu()"
              class="mt-1 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Start Analysis
            </a>
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly appConstants = APP_CONSTANTS;
  readonly navLinks = NAV_LINKS;
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
