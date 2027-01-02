import { LanguageService } from '../../../core/i18n/language.service';
import { LocalizePipe } from '../../../core/i18n/localize.pipe';
import { Component, Input, inject, signal } from '@angular/core';
import { UnifiedRecommendationResult } from '../services/recommendation-api.service';

@Component({
  imports: [LocalizePipe],
  selector: 'app-field-details',
  standalone: true,
  template: `
    <section class="mt-8 text-slate-800 [overflow-wrap:anywhere]">
      <h2 class="font-display text-xl font-bold text-green-950">{{ 'Detailed field analysis' | localize }}</h2>
      <p class="mt-1 text-sm text-slate-600">{{ 'Open a section to see how it applies to this field.' | localize }}</p>
      <div class="mt-4 divide-y divide-green-100 rounded-xl border border-green-200">
        <details open class="p-4">
          <summary class="cursor-pointer font-semibold text-green-900">{{ 'Verified soil readings' | localize }}</summary>
          @for (item of result.soilAnalysis.classifications; track $index) {
            <div class="mt-3 rounded-lg bg-stone-50 p-3 text-sm">
              <h3 class="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <span>{{ label(item.key) | localize }}</span>
                <span class="rounded-lg bg-white px-2 py-1 text-green-900">
                  {{ item.qualifier || '' }}{{ item.value ?? 'N/A' }} {{ item.unit || '' }}
                  @if (item.basis) { · {{ item.basis | localize }} }
                  @if (item.classification) { · {{ item.classification | localize }} }
                </span>
              </h3>
              @if (result.explanation.soilInsights?.[$index]; as insight) {
                @if (insight.factId === item.key) {
                  <p class="mt-2 leading-relaxed">{{ insight.explanation | localize }}</p>
                }
              }
            </div>
          }
        </details>
        @for (section of result.explanation.sections; track section.id) {
          <details class="p-4">
            <summary class="cursor-pointer font-semibold text-green-900">{{ section.title | localize }}</summary>
            <p class="mt-3 whitespace-pre-line text-sm leading-relaxed">{{ section.text | localize }}</p>
            @if (section.id === 'costs' && result.agronomy.fertilizers.length) {
              <div class="mt-4 rounded-lg bg-green-50 p-4 text-sm">
                <h3 class="font-bold">{{ 'Estimate product costs' | localize }}</h3>
                <p class="my-2 text-slate-600">{{ 'Enter local prices in rupees per kg. Prices stay on this page. Totals exclude labour and delivery.' | localize }}</p>
                @for (product of result.agronomy.fertilizers; track product.productId) {
                  <label class="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span>{{ product.fertilizerName }} · {{ product.totalFieldKg }} kg</span>
                    <input #price type="number" min="0" max="10000000" step="0.01" inputmode="decimal"
                      (input)="setPrice(product.productId, price)" placeholder="{{ '₹ / kg' | localize }}"
                      class="w-32 rounded-lg border border-green-300 bg-white p-2 invalid:border-red-600" />
                  </label>
                }
                <p aria-live="polite" class="mt-4 font-semibold text-green-900">{{ cost() | localize }}</p>
              </div>
            }
          </details>
        }
      </div>
    </section>
  `,
})
export class FieldDetailsComponent {
  @Input({ required: true }) result!: UnifiedRecommendationResult;
  private readonly language = inject(LanguageService);
  private readonly prices = signal<Record<string, number | null>>({});
  private readonly currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

  label(key: string): string {
    return key === 'ph' ? 'pH' : (key.charAt(0).toUpperCase() + key.slice(1)).replaceAll('_', ' ');
  }

  setPrice(id: string, input: HTMLInputElement): void {
    const value = input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
    this.prices.update(prices => ({ ...prices, [id]: value }));
  }

  cost(): string {
    let total = 0;
    for (const product of this.result.agronomy.fertilizers) {
      const price = this.prices()[product.productId];
      if (price == null || product.totalFieldKg == null) return 'Enter a valid price for every product to see the total.';
      total += price * product.totalFieldKg;
    }
    return this.language.localize('Estimated field cost') + ' · ' + this.currency.format(total);
  }
}
