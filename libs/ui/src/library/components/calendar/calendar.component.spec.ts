import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { CalendarComponent } from './calendar.component';

@Component({
  imports: [CalendarComponent],
  template: `
    <lib-calendar
      [locale]="locale()"
      [max]="max()"
      [min]="min()"
      [selected]="selected()"
      (cancelled)="cancels = cancels + 1"
      (dateSelected)="picked.push($event)"
    ></lib-calendar>
  `,
})
class HostComponent {
  public readonly locale: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  public readonly selected: WritableSignal<Date | string | null> = signal<Date | string | null>('2026-12-05');
  public readonly min: WritableSignal<string | null> = signal<string | null>(null);
  public readonly max: WritableSignal<string | null> = signal<string | null>(null);
  public readonly picked: Date[] = [];
  public cancels = 0;
}

describe(CalendarComponent.name, () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let element: HTMLElement;
  let translate: TranslateService;

  function title(): string | undefined {
    return element.querySelector('.calendar-title')?.textContent?.trim();
  }

  function weekdayHeadings(): (string | null)[] {
    return Array.from(element.querySelectorAll('th')).map((th: Element) => th.getAttribute('abbr'));
  }

  function dayButton(label: string, inMonth = true): HTMLButtonElement {
    const buttons: HTMLButtonElement[] = Array.from(element.querySelectorAll<HTMLButtonElement>('.calendar-day'));
    const match: HTMLButtonElement | undefined = buttons.find(
      (button: HTMLButtonElement) =>
        button.textContent?.trim() === label && button.classList.contains('is-outside') !== inMonth,
    );
    if (!match) {
      throw new Error(`No day ${label}`);
    }
    return match;
  }

  function activeDay(): HTMLButtonElement | null {
    return element.querySelector<HTMLButtonElement>('.calendar-day[tabindex="0"]');
  }

  async function press(key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
    const event: KeyboardEvent = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    activeDay()!.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideTranslateService()] });
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('pt', { locale: 'pt-BR' });
    translate.setTranslation('en', { locale: 'en-US' });
    translate.use('pt');

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
    element = fixture.nativeElement.querySelector('lib-calendar');
  });

  it('shows the month of the selected day in the application language', async () => {
    expect(title()).toBe('dezembro de 2026');
    expect(dayButton('5').getAttribute('aria-label')).toBe('sábado, 5 de dezembro de 2026');

    translate.use('en');
    await fixture.whenStable();

    expect(title()).toBe('December 2026');
    expect(dayButton('5').getAttribute('aria-label')).toBe('Saturday, December 5, 2026');
  });

  it('starts the week on the locale first day', async () => {
    expect(weekdayHeadings()[0]).toBe('domingo');

    host.locale.set('de-DE');
    await fixture.whenStable();

    expect(weekdayHeadings()[0]).toBe('Montag');
    expect(weekdayHeadings()).toHaveLength(7);
  });

  it('marks the selected day and gives it the focus stop', () => {
    const selected: HTMLButtonElement = dayButton('5');

    expect(selected.classList).toContain('is-selected');
    expect(selected.closest('td')?.getAttribute('aria-selected')).toBe('true');
    expect(activeDay()).toBe(selected);
  });

  it('emits the day the user clicks', () => {
    dayButton('24').click();

    expect(host.picked).toEqual([new Date(2026, 11, 24)]);
  });

  it('disables the days outside min and max and emits nothing for them', async () => {
    host.min.set('2026-12-03');
    host.max.set('2026-12-20');
    await fixture.whenStable();

    expect(dayButton('2').disabled).toBe(true);
    expect(dayButton('3').disabled).toBe(false);
    expect(dayButton('20').disabled).toBe(false);
    expect(dayButton('21').disabled).toBe(true);
    expect(element.querySelector<HTMLButtonElement>('.calendar-nav[aria-label="novembro de 2026"]')?.disabled).toBe(
      true,
    );

    dayButton('21').click();
    expect(host.picked).toEqual([]);
  });

  it('moves the focus stop with the arrow keys and Home and End', async () => {
    await press('ArrowRight');
    expect(activeDay()?.textContent?.trim()).toBe('6');

    await press('ArrowDown');
    expect(activeDay()?.textContent?.trim()).toBe('13');

    await press('ArrowLeft');
    expect(activeDay()?.textContent?.trim()).toBe('12');

    await press('ArrowUp');
    expect(activeDay()?.textContent?.trim()).toBe('5');

    // 5 December 2026 is a Saturday; in pt-BR the week runs Sunday to Saturday.
    await press('Home');
    expect(activeDay()?.textContent?.trim()).toBe('29');

    await press('End');
    expect(activeDay()?.textContent?.trim()).toBe('5');
  });

  it('changes the month with Page Down and Page Up, and the year with Shift', async () => {
    const event: KeyboardEvent = await press('PageDown');
    expect(event.defaultPrevented).toBe(true);
    expect(title()).toBe('janeiro de 2027');
    expect(activeDay()?.textContent?.trim()).toBe('5');

    await press('PageUp');
    expect(title()).toBe('dezembro de 2026');

    await press('PageUp', { shiftKey: true });
    expect(title()).toBe('dezembro de 2025');
  });

  it('keeps the day within the month it moves to', async () => {
    host.selected.set('2027-01-31');
    await fixture.whenStable();

    await press('PageDown');

    expect(title()).toBe('fevereiro de 2027');
    expect(activeDay()?.textContent?.trim()).toBe('28');
  });

  it('picks the active day with Enter', async () => {
    await press('ArrowRight');
    await press('Enter');

    expect(host.picked).toEqual([new Date(2026, 11, 6)]);
  });

  it('does not move the focus stop past max', async () => {
    host.max.set('2026-12-07');
    await fixture.whenStable();

    await press('ArrowDown');

    expect(activeDay()?.textContent?.trim()).toBe('7');
  });

  it('emits cancelled on Escape', async () => {
    const event: KeyboardEvent = await press('Escape');

    expect(host.cancels).toBe(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('moves between months with the header buttons', async () => {
    element.querySelector<HTMLButtonElement>('.calendar-nav[aria-label="janeiro de 2027"]')!.click();
    await fixture.whenStable();

    expect(title()).toBe('janeiro de 2027');
  });
});
