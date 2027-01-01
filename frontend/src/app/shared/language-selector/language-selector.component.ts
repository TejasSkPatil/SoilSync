import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../core/i18n/language.service';
import { SupportedLanguage } from '../../core/models/authenticated-user.model';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="inline-flex items-center">
      <select
        [ngModel]="languageService.currentLanguage()"
        (ngModelChange)="onSelect($event)"
        [attr.aria-label]="languageService.translate('nav.languageLabel')"
        class="min-h-[38px] rounded-xl border border-[#E2E8E0] bg-white px-2.5 py-1 text-xs font-semibold text-[#17251B] hover:border-[#166534] focus:border-[#166534] focus:outline-none"
      >
        @for (lang of languageService.supportedLanguages; track lang.code) {
          <option [value]="lang.code">{{ lang.nativeName }}</option>
        }
      </select>
    </div>
  `,
})
export class LanguageSelectorComponent {
  readonly languageService = inject(LanguageService);

  onSelect(lang: SupportedLanguage): void {
    void this.languageService.setLanguage(lang, { explicit: true });
  }
}
