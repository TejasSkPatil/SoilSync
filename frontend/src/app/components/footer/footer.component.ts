import { LocalizePipe } from '../../core/i18n/localize.pipe';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONSTANTS } from '../../core';
import { BrandLogoComponent } from '../../shared';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [LocalizePipe, RouterLink, BrandLogoComponent],
  template: `
    <footer class="border-t border-[#E2E8E0] bg-white">
      <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div class="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div class="sm:col-span-2 lg:col-span-1">
            <app-brand-logo
              [appName]="appConstants.appName"
              [subtitle]="appConstants.appSubtitle | localize"
            />
            <p class="mt-3 text-sm leading-relaxed text-[#64748B]">
              {{ appConstants.tagline | localize }}
            </p>
          </div>

          <div>
            <h3 class="font-display text-sm font-semibold text-[#17251B]">{{ 'Quick Links' | localize }}</h3>
            <ul class="mt-3 space-y-2 text-sm text-[#64748B]">
              <li><a routerLink="/" class="hover:text-[#166534]">{{ 'Home' | localize }}</a></li>
              <li><a routerLink="/upload" class="hover:text-[#166534]">{{ 'Upload Soil Report' | localize }}</a></li>
              <li><a routerLink="/manual-entry" class="hover:text-[#166534]">{{ 'Manual Soil Entry' | localize }}</a></li>
              <li><a routerLink="/history" class="hover:text-[#166534]">{{ 'My Reports' | localize }}</a></li>
            </ul>
          </div>

          <div>
            <h3 class="font-display text-sm font-semibold text-[#17251B]">{{ 'Help & Support' | localize }}</h3>
            <ul class="mt-3 space-y-2 text-sm text-[#64748B]">
              <li><a routerLink="/about" class="hover:text-[#166534]">{{ 'About SoilSync' | localize }}</a></li>
              <li><a routerLink="/help" class="hover:text-[#166534]">{{ 'Help & FAQ' | localize }}</a></li>
              <li><a routerLink="/help" fragment="privacy" class="hover:text-[#166534]">{{ 'Privacy Information' | localize }}</a></li>
            </ul>
          </div>

          <div>
            <h3 class="font-display text-sm font-semibold text-[#17251B]">{{ 'Agricultural Advisory' | localize }}</h3>
            <p class="mt-3 text-xs leading-relaxed text-[#64748B]">
              {{ 'SoilSync provides decision-support guidance. Always verify soil test units and consult your local Krishi Vigyan Kendra (KVK) or agronomist before applying fertilizers.' | localize }}
            </p>
          </div>
        </div>

        <div class="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[#E2E8E0] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center">
          <p>&copy; 2026 {{ appConstants.appName | localize }}{{ '. Built for Indian agriculture.' | localize }}</p>
          <p>{{ 'Phase' | localize }} {{ appConstants.phase }} {{ 'Frontend' | localize }}</p>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly appConstants = APP_CONSTANTS;
}
