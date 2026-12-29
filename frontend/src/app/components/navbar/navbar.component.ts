import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-40 border-b border-[#166534]/10 bg-white/95 backdrop-blur">
      <nav
        class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        <a
          routerLink="/"
          class="flex items-center gap-2.5 text-[#166534] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] rounded-lg"
        >
          <span
            class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534] shadow-sm"
            aria-hidden="true"
          >
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
          </span>
          <div class="flex flex-col">
            <span class="font-display text-lg font-bold leading-tight tracking-tight text-[#166534]">
              SoilSync
            </span>
            <span class="text-[11px] font-medium text-[#92400E]">
              Smart Soil Care
            </span>
          </div>
        </a>

        <!-- Desktop Navigation -->
        <div class="hidden items-center gap-2 md:flex">
          <a
            routerLink="/"
            routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
            [routerLinkActiveOptions]="{ exact: true }"
            class="rounded-lg px-3.5 py-2 text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
          >
            Home
          </a>
          <a
            routerLink="/upload"
            routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
            class="rounded-lg px-3.5 py-2 text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
          >
            Upload Report
          </a>
          <a
            routerLink="/history"
            routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
            class="rounded-lg px-3.5 py-2 text-sm font-medium text-[#1F2937] transition-colors hover:bg-[#DCFCE7]/60 hover:text-[#166534]"
          >
            History
          </a>
          <a
            routerLink="/upload"
            class="ml-2 inline-flex items-center gap-2 rounded-xl bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#14532D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] focus-visible:ring-offset-2"
          >
            Start Soil Analysis
          </a>
        </div>

        <!-- Mobile Menu Button -->
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-lg p-2 text-[#1F2937] hover:bg-[#DCFCE7]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] md:hidden"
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

      <!-- Mobile Menu -->
      @if (mobileMenuOpen()) {
        <div class="border-t border-[#166534]/10 bg-white px-4 py-3 md:hidden">
          <div class="flex flex-col gap-1.5">
            <a
              routerLink="/"
              (click)="closeMobileMenu()"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              [routerLinkActiveOptions]="{ exact: true }"
              class="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1F2937]"
            >
              Home
            </a>
            <a
              routerLink="/upload"
              (click)="closeMobileMenu()"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              class="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1F2937]"
            >
              Upload Report
            </a>
            <a
              routerLink="/history"
              (click)="closeMobileMenu()"
              routerLinkActive="bg-[#DCFCE7] text-[#166534] font-semibold"
              class="rounded-lg px-3 py-2.5 text-sm font-medium text-[#1F2937]"
            >
              History
            </a>
            <a
              routerLink="/upload"
              (click)="closeMobileMenu()"
              class="mt-1 inline-flex items-center justify-center rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Start Soil Analysis
            </a>
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly mobileMenuOpen = signal(false);

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
