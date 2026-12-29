import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  INDIAN_STATES,
  PREVIOUS_CROPS,
  QUESTIONNAIRE_QUESTIONS,
  SUPPORTED_CROPS,
} from '../../core';
import { environment } from '../../../environments/environment';
import { CropId, FarmDetails } from '../../models';
import { AnalysisService, ToastService } from '../../services';
import { AnalysisStateService } from '../../state/analysis-state.service';
import { DemoBannerComponent, IconComponent, ProgressStepperComponent } from '../../shared';

@Component({
  selector: 'app-questionnaire',
  standalone: true,
  imports: [FormsModule, RouterLink, ProgressStepperComponent, DemoBannerComponent, IconComponent],
  template: `
    <section class="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <app-progress-stepper [currentStep]="3" />

      @if (analysisState.isDemoActive()) {
        <app-demo-banner />
      }

      @if (!inReviewMode()) {
        @let q = currentQuestion();
        <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
          <!-- Question Progress Header -->
          <div class="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Question {{ currentIndex() + 1 }} of {{ questions.length }}</span>
            <span>{{ progressPercent() }}% Complete</span>
          </div>
          <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCFCE7]">
            <div
              class="h-full rounded-full bg-[#166534] transition-all duration-300"
              [style.width.%]="progressPercent()"
            ></div>
          </div>

          <!-- Question Title -->
          <div class="mt-6 flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
              <app-icon [name]="q.icon" sizeClass="h-5 w-5" />
            </span>
            <div>
              <h1 class="font-display text-xl font-bold text-[#17251B] sm:text-2xl">
                {{ q.title }}
              </h1>
              <p class="mt-1 text-sm text-[#64748B]">{{ q.explanation }}</p>
            </div>
          </div>

          @if (stepError()) {
            <div
              role="alert"
              class="mt-4 flex items-center gap-2 rounded-xl border border-[#DC2626]/30 bg-red-50 px-4 py-3 text-sm font-medium text-[#DC2626]"
            >
              <app-icon name="alert-triangle" sizeClass="h-5 w-5 shrink-0" />
              <span>{{ stepError() }}</span>
            </div>
          }

          <!-- Dynamic Question Renderer -->
          <div class="mt-6">
            @switch (q.id) {
              @case ('crop') {
                <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  @for (crop of crops; track crop.id) {
                    <button
                      type="button"
                      (click)="selectCrop(crop.id)"
                      class="overflow-hidden rounded-2xl border-2 text-left transition-all"
                      [class]="
                        farm().crop === crop.id
                          ? 'border-[#166534] bg-[#F0FDF4] ring-2 ring-[#DCFCE7]'
                          : 'border-[#E2E8E0] bg-white hover:border-[#166534]/50'
                      "
                    >
                      <img
                        [src]="crop.imagePath"
                        [alt]="crop.name"
                        class="h-28 w-full object-cover"
                      />
                      <div class="p-3.5">
                        <p class="font-display text-base font-bold text-[#17251B]">{{ crop.name }}</p>
                        <p class="text-xs text-[#64748B]">{{ crop.localName }} &bull; {{ crop.seasonHint }}</p>
                      </div>
                    </button>
                  }
                </div>
              }

              @case ('area') {
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label for="farm-area" class="block text-sm font-semibold text-[#17251B]">
                      Total Area
                    </label>
                    <input
                      id="farm-area"
                      type="number"
                      min="0.01"
                      step="any"
                      [ngModel]="farm().area"
                      (ngModelChange)="patchFarm({ area: $event !== null && $event !== '' ? +$event : null })"
                      placeholder="e.g. 2.5"
                      class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label for="area-unit" class="block text-sm font-semibold text-[#17251B]">
                      Unit
                    </label>
                    <select
                      id="area-unit"
                      [ngModel]="farm().areaUnit"
                      (ngModelChange)="patchFarm({ areaUnit: $event })"
                      class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    >
                      <option value="acres">Acres</option>
                      <option value="hectares">Hectares</option>
                    </select>
                  </div>
                </div>
              }

              @case ('location') {
                <div class="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label for="farm-state" class="block text-sm font-semibold text-[#17251B]">State *</label>
                    <select
                      id="farm-state"
                      [ngModel]="farm().location.state"
                      (ngModelChange)="patchLocation({ state: $event })"
                      class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    >
                      <option value="">Select state</option>
                      @for (st of states; track st) {
                        <option [value]="st">{{ st }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label for="farm-district" class="block text-sm font-semibold text-[#17251B]">District *</label>
                    <input
                      id="farm-district"
                      type="text"
                      [ngModel]="farm().location.district"
                      (ngModelChange)="patchLocation({ district: $event })"
                      placeholder="e.g. Nashik"
                      class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label for="farm-village" class="block text-sm font-semibold text-[#17251B]">Village (Optional)</label>
                    <input
                      id="farm-village"
                      type="text"
                      [ngModel]="farm().location.village"
                      (ngModelChange)="patchLocation({ village: $event })"
                      placeholder="e.g. Niphad"
                      class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3.5 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                    />
                  </div>
                </div>
              }

              @case ('season') {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (opt of q.options; track opt.value) {
                    <button
                      type="button"
                      (click)="patchFarm({ season: opt.value })"
                      class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors"
                      [class]="
                        farm().season === opt.value
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>
              }

              @case ('soilTexture') {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (opt of q.options; track opt.value) {
                    <button
                      type="button"
                      (click)="selectSoilType(opt.value)"
                      class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors"
                      [class]="
                        farm().soilTexture === opt.value
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>
              }

              @case ('irrigationMethod') {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (opt of q.options; track opt.value) {
                    <button
                      type="button"
                      (click)="patchFarm({ irrigationMethod: opt.value })"
                      class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-colors"
                      [class]="
                        farm().irrigationMethod === opt.value
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>
              }

              @case ('previousCrop') {
                <div class="space-y-3">
                  <input
                    type="search"
                    [ngModel]="prevCropFilter()"
                    (ngModelChange)="prevCropFilter.set($event)"
                    placeholder="Search previous crop..."
                    aria-label="Search previous crop"
                    class="min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm text-[#17251B] focus:border-[#166534] focus:outline-none"
                  />
                  <div class="grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
                    @for (cropName of filteredPreviousCrops(); track cropName) {
                      <button
                        type="button"
                        (click)="patchFarm({ previousCrop: cropName })"
                        class="min-h-[44px] rounded-xl border-2 px-3.5 py-2 text-left text-sm font-medium"
                        [class]="
                          farm().previousCrop === cropName
                            ? 'border-[#166534] bg-[#F0FDF4] text-[#166534] font-semibold'
                            : 'border-[#E2E8E0] bg-white text-[#17251B] hover:border-[#166534]/50'
                        "
                      >
                        {{ cropName }}
                      </button>
                    }
                  </div>
                </div>
              }

              @case ('fertilizerHistory') {
                <div class="space-y-4">
                  <div class="grid gap-3 sm:grid-cols-3">
                    @for (opt of q.options; track opt.value) {
                      <button
                        type="button"
                        (click)="setFertilizerApplied($any(opt.value))"
                        class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-semibold"
                        [class]="
                          farm().fertilizerHistory.applied === opt.value
                            ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                            : 'border-[#E2E8E0] bg-white text-[#17251B]'
                        "
                      >
                        {{ opt.label }}
                      </button>
                    }
                  </div>

                  @if (farm().fertilizerHistory.applied === 'yes') {
                    <div class="grid gap-3 rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:grid-cols-2">
                      <div>
                        <label for="fert-name" class="block text-xs font-semibold text-[#17251B]">Fertilizer Name</label>
                        <input
                          id="fert-name"
                          type="text"
                          [ngModel]="farm().fertilizerHistory.fertilizerName"
                          (ngModelChange)="patchFertilizerHistory({ fertilizerName: $event })"
                          placeholder="e.g. Urea / DAP"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label for="fert-period" class="block text-xs font-semibold text-[#17251B]">When Applied</label>
                        <input
                          id="fert-period"
                          type="text"
                          [ngModel]="farm().fertilizerHistory.appliedPeriod"
                          (ngModelChange)="patchFertilizerHistory({ appliedPeriod: $event })"
                          placeholder="e.g. 2 weeks ago"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label for="fert-qty" class="block text-xs font-semibold text-[#17251B]">Quantity</label>
                        <input
                          id="fert-qty"
                          type="number"
                          min="0"
                          [ngModel]="farm().fertilizerHistory.quantity"
                          (ngModelChange)="patchFertilizerHistory({ quantity: $event !== null && $event !== '' ? +$event : null })"
                          placeholder="e.g. 50"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label for="fert-unit" class="block text-xs font-semibold text-[#17251B]">Unit</label>
                        <select
                          id="fert-unit"
                          [ngModel]="farm().fertilizerHistory.unit || 'kg/acre'"
                          (ngModelChange)="patchFertilizerHistory({ unit: $event })"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        >
                          <option value="kg/acre">kg/acre</option>
                          <option value="kg/ha">kg/ha</option>
                          <option value="bags (50 kg)">bags (50 kg)</option>
                        </select>
                      </div>
                    </div>
                  }
                </div>
              }

              @case ('organicManure') {
                <div class="space-y-4">
                  <div class="grid gap-3 sm:grid-cols-3">
                    @for (opt of q.options; track opt.value) {
                      <button
                        type="button"
                        (click)="setManureApplied($any(opt.value))"
                        class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-sm font-semibold"
                        [class]="
                          farm().organicManure.applied === opt.value
                            ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                            : 'border-[#E2E8E0] bg-white text-[#17251B]'
                        "
                      >
                        {{ opt.label }}
                      </button>
                    }
                  </div>

                  @if (farm().organicManure.applied === 'yes') {
                    <div class="grid gap-3 rounded-xl border border-[#E2E8E0] bg-[#F8FAF5] p-4 sm:grid-cols-2">
                      <div>
                        <label for="manure-type" class="block text-xs font-semibold text-[#17251B]">Manure Type (Optional)</label>
                        <input
                          id="manure-type"
                          type="text"
                          [ngModel]="farm().organicManure.manureType"
                          (ngModelChange)="patchOrganicManure({ manureType: $event })"
                          placeholder="e.g. Farmyard Manure / Vermicompost"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label for="manure-qty" class="block text-xs font-semibold text-[#17251B]">Approx. Quantity (tonnes/acre, Optional)</label>
                        <input
                          id="manure-qty"
                          type="number"
                          min="0"
                          [ngModel]="farm().organicManure.quantity"
                          (ngModelChange)="patchOrganicManure({ quantity: $event !== null && $event !== '' ? +$event : null })"
                          placeholder="e.g. 2"
                          class="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-3 text-sm"
                        />
                      </div>
                    </div>
                  }
                </div>
              }

              @case ('waterAvailability') {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (opt of q.options; track opt.value) {
                    <button
                      type="button"
                      (click)="patchFarm({ waterAvailability: opt.value })"
                      class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold"
                      [class]="
                        farm().waterAvailability === opt.value
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8E0] bg-white text-[#17251B]'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>
              }

              @case ('farmingProblems') {
                <div class="grid gap-3 sm:grid-cols-2">
                  @for (opt of q.options; track opt.value) {
                    <button
                      type="button"
                      (click)="toggleProblem(opt.value)"
                      class="min-h-[48px] rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold"
                      [class]="
                        farm().farmingProblems.includes(opt.value)
                          ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                          : 'border-[#E2E8E0] bg-white text-[#17251B]'
                      "
                    >
                      {{ opt.label }}
                    </button>
                  }
                </div>
              }

              @case ('expectedYield') {
                <div class="space-y-4">
                  <div class="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label for="exp-yield" class="block text-sm font-semibold text-[#17251B]">
                        Expected Yield (Optional)
                      </label>
                      <input
                        id="exp-yield"
                        type="number"
                        min="0"
                        step="any"
                        [disabled]="!!farm().expectedYieldNotSure"
                        [ngModel]="farm().expectedYield"
                        (ngModelChange)="patchFarm({ expectedYield: $event !== null && $event !== '' ? +$event : null })"
                        placeholder="e.g. 18"
                        class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
                      />
                    </div>
                    <div>
                      <label for="exp-yield-unit" class="block text-sm font-semibold text-[#17251B]">
                        Unit
                      </label>
                      <select
                        id="exp-yield-unit"
                        [disabled]="!!farm().expectedYieldNotSure"
                        [ngModel]="farm().expectedYieldUnit"
                        (ngModelChange)="patchFarm({ expectedYieldUnit: $event })"
                        class="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8E0] bg-white px-4 text-sm disabled:bg-gray-100"
                      >
                        <option value="quintals/acre">quintals/acre</option>
                        <option value="tonnes/hectare">tonnes/hectare</option>
                        <option value="kg/acre">kg/acre</option>
                      </select>
                    </div>
                  </div>
                  <label class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#17251B]">
                    <input
                      type="checkbox"
                      [ngModel]="farm().expectedYieldNotSure"
                      (ngModelChange)="patchFarm({ expectedYieldNotSure: $event, expectedYield: $event ? null : farm().expectedYield })"
                      class="h-4 w-4 rounded border-[#166534] text-[#166534]"
                    />
                    Not Sure
                  </label>
                </div>
              }
            }
          </div>

          <!-- Navigation -->
          <div class="mt-8 flex items-center justify-between border-t border-[#E2E8E0] pt-6">
            <button
              type="button"
              (click)="previousStep()"
              class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
            >
              <app-icon name="chevron-left" sizeClass="h-4 w-4" />
              {{ currentIndex() === 0 ? 'Back to Verify' : 'Previous' }}
            </button>

            <button
              type="button"
              (click)="nextStep()"
              class="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D]"
            >
              {{ currentIndex() === questions.length - 1 ? 'Review Answers' : 'Next' }}
              <app-icon name="chevron-right" sizeClass="h-4 w-4" />
            </button>
          </div>
        </div>
      } @else {
        <!-- Review Before Analysis Screen -->
        <div class="rounded-2xl border border-[#E2E8E0] bg-white p-6 shadow-sm sm:p-8">
          <h1 class="font-display text-2xl font-bold text-[#17251B] sm:text-3xl">
            Review Before Analysis
          </h1>
          <p class="mt-1.5 text-sm text-[#64748B]">
            Confirm your verified soil parameters and farm details before requesting fertilizer recommendations.
          </p>

          <div class="mt-6 grid gap-6 md:grid-cols-2">
            <!-- Soil Summary -->
            <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
              <div class="flex items-center justify-between">
                <h2 class="font-display text-base font-bold text-[#166534]">Verified Soil Parameters</h2>
                <a routerLink="/verify" class="text-xs font-semibold text-[#166534] hover:underline">
                  Edit Soil Details
                </a>
              </div>
              <dl class="mt-4 space-y-2 text-sm">
                @for (p of enteredParameters(); track p.key) {
                  <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                    <dt class="text-[#64748B]">{{ p.label }}</dt>
                    <dd class="font-semibold text-[#17251B]">
                      {{ p.measurement.value }} {{ p.measurement.unit }}
                    </dd>
                  </div>
                }
              </dl>
            </div>

            <!-- Farm Summary -->
            <div class="rounded-2xl border border-[#E2E8E0] bg-[#F8FAF5] p-5">
              <div class="flex items-center justify-between">
                <h2 class="font-display text-base font-bold text-[#166534]">Farm &amp; Crop Details</h2>
                <button
                  type="button"
                  (click)="editFarmDetails()"
                  class="text-xs font-semibold text-[#166534] hover:underline"
                >
                  Edit Farm Details
                </button>
              </div>
              <dl class="mt-4 space-y-2 text-sm">
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Crop</dt>
                  <dd class="font-semibold capitalize text-[#17251B]">{{ farm().crop }}</dd>
                </div>
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Area</dt>
                  <dd class="font-semibold text-[#17251B]">{{ farm().area }} {{ farm().areaUnit }}</dd>
                </div>
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Location</dt>
                  <dd class="font-semibold text-[#17251B]">
                    {{ farm().location.district }}, {{ farm().location.state }}
                  </dd>
                </div>
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Season</dt>
                  <dd class="font-semibold text-[#17251B]">{{ farm().season }}</dd>
                </div>
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Soil Type</dt>
                  <dd class="font-semibold text-[#17251B]">{{ farm().soilTexture }}</dd>
                </div>
                <div class="flex justify-between border-b border-[#E2E8E0]/60 pb-1.5">
                  <dt class="text-[#64748B]">Irrigation</dt>
                  <dd class="font-semibold text-[#17251B]">{{ farm().irrigationMethod }}</dd>
                </div>
                <div class="flex justify-between pb-1">
                  <dt class="text-[#64748B]">Previous Crop</dt>
                  <dd class="font-semibold text-[#17251B]">{{ farm().previousCrop }}</dd>
                </div>
              </dl>
            </div>
          </div>

          @if (backendError()) {
            <div
              role="alert"
              class="mt-6 rounded-2xl border border-[#D97706]/40 bg-amber-50 p-5 text-sm text-[#92400E]"
            >
              <p class="font-bold">Analysis Backend Unavailable</p>
              <p class="mt-1">{{ backendError() }}</p>
              @if (demoEnabled) {
                <button
                  type="button"
                  (click)="viewSampleResults()"
                  class="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#92400E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#78350F]"
                >
                  View Sample Results (Demo Mode)
                </button>
              }
            </div>
          }

          <div class="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#E2E8E0] pt-6 sm:flex-row sm:items-center">
            <button
              type="button"
              (click)="inReviewMode.set(false)"
              class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8E0] bg-white px-4 py-2.5 text-sm font-medium text-[#17251B] hover:bg-gray-50"
            >
              Back to Questions
            </button>

            <button
              type="button"
              [disabled]="submitting()"
              (click)="generateAnalysis()"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#166534] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] disabled:opacity-60"
            >
              {{ submitting() ? 'Connecting to Backend...' : 'Generate Analysis' }}
            </button>
          </div>
        </div>
      }
    </section>
  `,
})
export class QuestionnaireComponent implements OnInit {
  readonly analysisState = inject(AnalysisStateService);
  private readonly analysisService = inject(AnalysisService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly questions = QUESTIONNAIRE_QUESTIONS;
  readonly crops = SUPPORTED_CROPS;
  readonly states = INDIAN_STATES;
  readonly demoEnabled = environment.demoMode;

  readonly currentIndex = signal(0);
  readonly inReviewMode = signal(false);
  readonly stepError = signal<string | null>(null);
  readonly backendError = signal<string | null>(null);
  readonly submitting = signal(false);
  readonly prevCropFilter = signal('');

  readonly farm = this.analysisState.farmDetails;
  readonly currentQuestion = computed(() => this.questions[this.currentIndex()]);
  readonly progressPercent = computed(() =>
    Math.round(((this.currentIndex() + 1) / this.questions.length) * 100)
  );
  readonly enteredParameters = computed(() =>
    this.analysisState.soilParameters().filter((p) => p.measurement.value !== null)
  );
  readonly filteredPreviousCrops = computed(() => {
    const q = this.prevCropFilter().trim().toLowerCase();
    return PREVIOUS_CROPS.filter((c) => !q || c.toLowerCase().includes(q));
  });

  ngOnInit(): void {
    this.currentIndex.set(this.analysisState.currentQuestionStep());
  }

  selectCrop(cropId: CropId): void {
    this.patchFarm({ crop: cropId });
  }

  selectSoilType(value: string): void {
    const isClassification = value === 'Black Soil' || value === 'Red Soil';
    this.patchFarm({
      soilTexture: value,
      soilClassification: isClassification ? value : '',
    });
  }

  setFertilizerApplied(applied: 'yes' | 'no' | 'not_sure'): void {
    if (applied === 'yes') {
      this.patchFarm({
        fertilizerHistory: { ...this.farm().fertilizerHistory, applied: 'yes' },
      });
    } else {
      // Remove obsolete dependent answers when earlier response changes
      this.patchFarm({ fertilizerHistory: { applied } });
    }
  }

  setManureApplied(applied: 'yes' | 'no' | 'not_sure'): void {
    if (applied === 'yes') {
      this.patchFarm({
        organicManure: { ...this.farm().organicManure, applied: 'yes' },
      });
    } else {
      this.patchFarm({ organicManure: { applied } });
    }
  }

  toggleProblem(problem: string): void {
    const current = this.farm().farmingProblems;
    if (problem === 'None') {
      this.patchFarm({ farmingProblems: ['None'] });
      return;
    }
    const withoutNone = current.filter((p) => p !== 'None');
    const exists = withoutNone.includes(problem);
    const updated = exists
      ? withoutNone.filter((p) => p !== problem)
      : [...withoutNone, problem];
    this.patchFarm({ farmingProblems: updated });
  }

  patchFarm(partial: Partial<FarmDetails>): void {
    this.analysisState.updateFarmDetails(partial);
  }

  patchLocation(partial: Partial<FarmDetails['location']>): void {
    this.patchFarm({ location: { ...this.farm().location, ...partial } });
  }

  patchFertilizerHistory(partial: Partial<FarmDetails['fertilizerHistory']>): void {
    this.patchFarm({
      fertilizerHistory: { ...this.farm().fertilizerHistory, ...partial },
    });
  }

  patchOrganicManure(partial: Partial<FarmDetails['organicManure']>): void {
    this.patchFarm({
      organicManure: { ...this.farm().organicManure, ...partial },
    });
  }

  previousStep(): void {
    this.stepError.set(null);
    if (this.currentIndex() === 0) {
      this.router.navigate(['/verify']);
      return;
    }
    const prev = this.currentIndex() - 1;
    this.currentIndex.set(prev);
    this.analysisState.currentQuestionStep.set(prev);
  }

  nextStep(): void {
    const error = this.validateCurrentQuestion();
    if (error) {
      this.stepError.set(error);
      return;
    }
    this.stepError.set(null);

    if (this.currentIndex() === this.questions.length - 1) {
      this.inReviewMode.set(true);
      return;
    }

    const next = this.currentIndex() + 1;
    this.currentIndex.set(next);
    this.analysisState.currentQuestionStep.set(next);
  }

  editFarmDetails(): void {
    this.inReviewMode.set(false);
    this.currentIndex.set(0);
    this.analysisState.currentQuestionStep.set(0);
  }

  generateAnalysis(): void {
    this.submitting.set(true);
    this.backendError.set(null);

    this.analysisService
      .analyzeSoil({
        soilParameters: this.analysisState.soilParameters(),
        farmDetails: this.farm(),
      })
      .subscribe((res) => {
        this.submitting.set(false);
        if (res.success && res.data) {
          this.analysisState.setAnalysisResult(res.data);
          this.router.navigate(['/results']);
        } else {
          this.backendError.set(
            res.error?.message ||
              'Recommendation engine is not connected yet. Live calculation is scheduled for Phase 6+.'
          );
        }
      });
  }

  viewSampleResults(): void {
    this.analysisState.loadSampleAnalysisResult();
    this.toast.show('Loaded illustrative sample analysis results (Demo Mode).', 'info');
    this.router.navigate(['/results']);
  }

  private validateCurrentQuestion(): string | null {
    const q = this.currentQuestion();
    const f = this.farm();

    switch (q.id) {
      case 'crop':
        return f.crop ? null : 'Please select a crop to continue.';
      case 'area':
        return f.area && f.area > 0 ? null : 'Please enter a valid farmland area greater than 0.';
      case 'location':
        return f.location.state && f.location.district.trim()
          ? null
          : 'Please select your state and enter your district.';
      case 'season':
        return f.season ? null : 'Please select a farming season.';
      case 'soilTexture':
        return f.soilTexture ? null : 'Please select your soil type.';
      case 'irrigationMethod':
        return f.irrigationMethod ? null : 'Please select an irrigation method.';
      case 'previousCrop':
        return f.previousCrop ? null : 'Please select your previous crop or Not Sure.';
      case 'waterAvailability':
        return f.waterAvailability ? null : 'Please select your water availability.';
      default:
        return null;
    }
  }
}
