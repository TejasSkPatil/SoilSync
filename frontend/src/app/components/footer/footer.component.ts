import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_CONSTANTS, NAV_LINKS } from '../../core';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="border-t border-[#166534]/10 bg-white">
      <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div class="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p class="font-display text-base font-bold text-[#166534]">
              {{ appConstants.appName }}
            </p>
            <p class="mt-1 text-sm text-[#1F2937]/75">
              {{ appConstants.tagline }}
            </p>
          </div>
          <nav class="flex flex-wrap gap-4 text-sm text-[#1F2937]/80" aria-label="Footer navigation">
            @for (link of navLinks; track link.path) {
              <a [routerLink]="link.path" class="hover:text-[#166534]">
                {{ link.label }}
              </a>
            }
          </nav>
        </div>
        <div class="mt-6 border-t border-gray-100 pt-4 text-xs text-[#1F2937]/60">
          {{ appConstants.appName }} &copy; 2026 &mdash; Phase {{ appConstants.phase }} Foundation
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  readonly appConstants = APP_CONSTANTS;
  readonly navLinks = NAV_LINKS;
}
