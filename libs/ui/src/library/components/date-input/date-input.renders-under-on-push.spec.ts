import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { DateInputComponent } from './date-input.component';

/**
 * The language can change long after the field painted: the user picks one in the top bar, and
 * ngx-translate tells the application through an event. The field has to re-format its text then,
 * though its own inputs and its form value did not change.
 */
@Component({
  imports: [DateInputComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <lib-date-input formControlName="due" mode="datetime"></lib-date-input>
    </form>
  `,
})
class DateInputHostComponent {
  public readonly form: FormGroup = new FormGroup({ due: new FormControl<string | null>('2026-12-05T14:30') });
}

describe(`${DateInputComponent.name} under an OnPush ancestor`, () => {
  let translate: TranslateService;

  function text(render: OnPushRender<DateInputHostComponent>, selector: string): string | undefined {
    return render.element.querySelector<HTMLInputElement>(selector)?.value;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('pt', { locale: 'pt-BR' });
    translate.setTranslation('en', { locale: 'en-US' });
    translate.use('pt');
  });

  it('re-formats the date and time when the language changes', async () => {
    const render: OnPushRender<DateInputHostComponent> = renderUnderOnPush(DateInputHostComponent);
    await render.fixture.whenStable();
    expect(text(render, '.date-field')).toBe('05/12/2026');
    expect(text(render, '.time-field')).toBe('14:30');

    translate.use('en');
    await render.fixture.whenStable();

    expect(text(render, '.date-field')).toBe('12/05/2026');
    expect(text(render, '.time-field')).toMatch(/^02:30\sPM$/);
  });

  it('shows a value the form writes after the first paint', async () => {
    const render: OnPushRender<DateInputHostComponent> = renderUnderOnPush(DateInputHostComponent);
    await render.fixture.whenStable();

    render.component.form.patchValue({ due: '2027-01-31T08:05' });
    await render.fixture.whenStable();

    expect(text(render, '.date-field')).toBe('31/01/2027');
    expect(text(render, '.time-field')).toBe('08:05');
  });
});
