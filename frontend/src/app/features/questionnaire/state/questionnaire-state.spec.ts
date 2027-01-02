import { TestBed } from '@angular/core/testing';
import { QuestionnaireStateService } from './questionnaire-state.service';
import { DynamicQuestion } from '../models/questionnaire-api.model';

describe('QuestionnaireStateService', () => {
  let service: QuestionnaireStateService;

  const q1: DynamicQuestion = {
    id: 'crop_type',
    category: 'crop',
    title: 'Which crop?',
    description: 'Select crop',
    type: 'crop_select',
    required: true,
    priority: 1,
    allowUnknown: false,
  };

  const q2: DynamicQuestion = {
    id: 'farm_area',
    category: 'farm',
    title: 'Area?',
    description: 'Enter area',
    type: 'numeric_with_unit',
    required: true,
    priority: 2,
    allowUnknown: false,
    units: ['acre', 'hectare'],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(QuestionnaireStateService);
  });

  it('preserves answers and supports backward navigation without losing history', () => {
    service.applyStepResponse({
      schemaVersion: '1.0',
      currentQuestion: q1,
      activeAnswers: [],
      removedQuestionIds: [],
      progress: { answered: 0, remainingRequired: 2, estimatedTotal: 5 },
      selectionSource: 'rules',
      aiFallbackNotice: null,
      complete: false,
    });

    service.upsertAnswer({ questionId: 'crop_type', value: 'wheat' });

    service.applyStepResponse({
      schemaVersion: '1.0',
      currentQuestion: q2,
      activeAnswers: [{ questionId: 'crop_type', value: 'wheat' }],
      removedQuestionIds: [],
      progress: { answered: 1, remainingRequired: 1, estimatedTotal: 5 },
      selectionSource: 'rules',
      aiFallbackNotice: null,
      complete: false,
    });

    expect(service.currentQuestion()?.id).toBe('farm_area');
    expect(service.navigateBackward()).toBe(true);
    expect(service.currentQuestion()?.id).toBe('crop_type');
    expect(service.currentAnswer()?.value).toBe('wheat');
  });

  it('resets all questionnaire state cleanly', () => {
    service.upsertAnswer({ questionId: 'crop_type', value: 'maize' });
    service.reset();
    expect(service.answers()).toEqual([]);
    expect(service.currentQuestion()).toBeNull();
    expect(service.complete()).toBe(false);
  });
});
