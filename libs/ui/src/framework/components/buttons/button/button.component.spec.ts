import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../services';
import { ButtonComponent } from './button.component';

describe(ButtonComponent.name, () => {
  let fixture: ComponentFixture<ButtonComponent>;
  let emitted: (string | undefined)[];

  const mainButton = (): HTMLElement => fixture.nativeElement.querySelector('.button');

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService(), { provide: AuthService, useValue: {} }],
    });
    fixture = TestBed.createComponent(ButtonComponent);
    fixture.componentRef.setInput('label', 'Period');
    emitted = [];
    fixture.componentInstance.action.subscribe((id: string | undefined) => emitted.push(id));
    await fixture.whenStable();
  });

  it('emits nothing more than the click without options', () => {
    mainButton().click();

    expect(emitted).toEqual([undefined]);
  });

  it('emits the id of the chosen option', async () => {
    fixture.componentRef.setInput('options', [
      { id: 'month', label: 'Month' },
      { id: 'year', label: 'Year' },
    ]);
    await fixture.whenStable();

    mainButton().click();
    await fixture.whenStable();
    const options: NodeListOf<HTMLElement> = document.querySelectorAll('.options-dropdown li');
    options[1].click();

    expect(emitted).toEqual(['year']);
  });

  it('announces the pressed state only when it has one', async () => {
    expect(mainButton().getAttribute('aria-pressed')).toBeNull();

    fixture.componentRef.setInput('pressed', false);
    await fixture.whenStable();
    expect(mainButton().getAttribute('aria-pressed')).toBe('false');

    fixture.componentRef.setInput('pressed', true);
    await fixture.whenStable();
    expect(mainButton().getAttribute('aria-pressed')).toBe('true');
    expect(mainButton().classList).toContain('pressed');
  });
});
