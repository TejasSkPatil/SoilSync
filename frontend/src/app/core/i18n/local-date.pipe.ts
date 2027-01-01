import { computed, inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService } from './language.service';

@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);
  private readonly formats = computed(() => {
    const locale = this.language.currentLocale();
    return {
      mediumDate: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }),
      medium: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' }),
    };
  });

  transform(value: string | number | Date | null | undefined, format: 'medium' | 'mediumDate'): string {
    if (value == null || value === '') return '';
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? this.formats()[format].format(date) : '';
  }
}
