import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TooltipDirective } from './tooltip.directive';

@Component({
  imports: [TooltipDirective],
  template: `
    <button
      type="button"
      aria-describedby="own-hint"
      [libTooltip]="text()"
      [tooltipDisabled]="disabled()"
      [tooltipDelay]="300"
    >
      Save
    </button>
    <span id="own-hint">Saves the record</span>
  `,
})
class HostComponent {
  public readonly text: WritableSignal<string> = signal('Save the record');
  public readonly disabled: WritableSignal<boolean> = signal(false);
}

describe('TooltipDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let overlayContainer: HTMLElement;

  const trigger = (): HTMLButtonElement => fixture.nativeElement.querySelector('button');
  const tooltip = (): HTMLElement | null => overlayContainer.querySelector('lib-tooltip');

  /** Moves the fake clock and lets Angular settle. */
  const advance = async (ms: number): Promise<void> => {
    await jest.advanceTimersByTimeAsync(ms);
    await fixture.whenStable();
  };

  beforeEach(async () => {
    // Fake only the timers the tooltip uses. Angular's zoneless scheduler races a timeout against an
    // animation frame, so leaving the frame real lets `whenStable()` settle.
    jest.useFakeTimers({ doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask', 'nextTick'] });

    await TestBed.configureTestingModule({
      imports: [HostComponent, TranslateModule.forRoot()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows on hover only after the delay', async () => {
    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    await advance(200);
    expect(tooltip()).toBeNull();

    await advance(100);
    expect(tooltip()?.textContent?.trim()).toBe('Save the record');
    expect(tooltip()?.getAttribute('role')).toBe('tooltip');
  });

  it('shows on keyboard focus', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    expect(tooltip()).not.toBeNull();
  });

  it('translates a key', async () => {
    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', { 'Hint-Save': 'Save the record now' });
    translate.use('en');
    fixture.componentInstance.text.set('Hint-Save');
    await fixture.whenStable();

    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    expect(tooltip()?.textContent?.trim()).toBe('Save the record now');
  });

  it('hides on Escape', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();

    expect(tooltip()).toBeNull();
  });

  it('keeps the Escape of a focused trigger, and lets a hover tooltip pass it on', async () => {
    const reached: string[] = [];
    const listener = (): number => reached.push('document');
    document.addEventListener('keydown', listener);

    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(reached).toEqual([]);

    trigger().dispatchEvent(new FocusEvent('focusout'));
    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    await advance(300);
    expect(tooltip()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(tooltip()).toBeNull();
    expect(reached).toEqual(['document']);

    document.removeEventListener('keydown', listener);
  });

  it('hides after the pointer leaves', async () => {
    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    await advance(300);

    trigger().dispatchEvent(new MouseEvent('mouseleave'));
    await advance(100);

    expect(tooltip()).toBeNull();
  });

  it('stays open while the pointer moves onto the tooltip', async () => {
    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    await advance(300);

    trigger().dispatchEvent(new MouseEvent('mouseleave'));
    overlayContainer.querySelector('.lib-tooltip-pane')?.dispatchEvent(new MouseEvent('mouseenter'));
    await advance(1000);

    expect(tooltip()).not.toBeNull();
  });

  it('hides on focus out', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    trigger().dispatchEvent(new FocusEvent('focusout'));
    await advance(100);

    expect(tooltip()).toBeNull();
  });

  it('points aria-describedby at the tooltip and restores it on hide', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    const id: string | null = tooltip()?.getAttribute('id') ?? null;
    expect(id).toMatch(/^lib-tooltip-/);
    expect(trigger().getAttribute('aria-describedby')).toBe(`own-hint ${id}`);

    trigger().dispatchEvent(new FocusEvent('focusout'));
    await advance(100);

    expect(trigger().getAttribute('aria-describedby')).toBe('own-hint');
  });

  it('describes the control inside a wrapper, which is what takes focus', async () => {
    @Component({
      imports: [TooltipDirective],
      template: `<span libTooltip="Refresh the list"><button type="button">Refresh</button></span>`,
    })
    class WrapperHostComponent {}

    const wrapperFixture: ComponentFixture<WrapperHostComponent> = TestBed.createComponent(WrapperHostComponent);
    await wrapperFixture.whenStable();
    const wrapper: HTMLElement = wrapperFixture.nativeElement.querySelector('span');
    const inner: HTMLElement = wrapperFixture.nativeElement.querySelector('button');

    inner.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await jest.advanceTimersByTimeAsync(300);
    await wrapperFixture.whenStable();

    expect(inner.getAttribute('aria-describedby')).toBe(tooltip()?.getAttribute('id') ?? null);
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false);
    wrapperFixture.destroy();
  });

  it('shows nothing while disabled', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();

    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(1000);

    expect(tooltip()).toBeNull();
    expect(trigger().getAttribute('aria-describedby')).toBe('own-hint');
  });

  it('hides an open tooltip when it becomes disabled', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);

    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();

    expect(tooltip()).toBeNull();
  });

  it('ignores the mouse events a browser emulates after a tap', async () => {
    trigger().dispatchEvent(new Event('touchstart'));
    trigger().dispatchEvent(new Event('touchend'));
    trigger().dispatchEvent(new MouseEvent('mouseenter'));
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(1000);

    expect(tooltip()).toBeNull();
  });

  it('shows on a long press', async () => {
    trigger().dispatchEvent(new Event('touchstart'));
    await advance(500);

    expect(tooltip()).not.toBeNull();
  });

  it('disposes the overlay when the trigger is destroyed', async () => {
    trigger().dispatchEvent(new FocusEvent('focusin'));
    await advance(300);
    expect(overlayContainer.querySelector('.lib-tooltip-pane')).not.toBeNull();

    fixture.destroy();

    expect(overlayContainer.querySelector('.lib-tooltip-pane')).toBeNull();
    expect(tooltip()).toBeNull();
  });
});

@Component({
  imports: [TooltipDirective],
  template: `
    <button type="button" libTooltip="Add a record" [tooltipDelay]="0">Add</button>
    <button type="button" libTooltip="Refresh the list" [tooltipDelay]="0">Refresh</button>
  `,
})
class TwoTriggersHostComponent {}

describe('TooltipDirective with two triggers', () => {
  it('shows one tooltip at a time', async () => {
    jest.useFakeTimers({ doNotFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask', 'nextTick'] });
    await TestBed.configureTestingModule({
      imports: [TwoTriggersHostComponent, TranslateModule.forRoot()],
    }).compileComponents();
    const container: HTMLElement = TestBed.inject(OverlayContainer).getContainerElement();
    const fixture: ComponentFixture<TwoTriggersHostComponent> = TestBed.createComponent(TwoTriggersHostComponent);
    await fixture.whenStable();
    const [add, refresh] = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];

    // One control has keyboard focus while the pointer rests on another.
    add.dispatchEvent(new FocusEvent('focusin'));
    await jest.advanceTimersByTimeAsync(0);
    await fixture.whenStable();
    refresh.dispatchEvent(new MouseEvent('mouseenter'));
    await jest.advanceTimersByTimeAsync(0);
    await fixture.whenStable();

    const shown: string[] = Array.from(container.querySelectorAll('lib-tooltip')).map(
      (tooltip: Element) => tooltip.textContent?.trim() ?? '',
    );
    expect(shown).toEqual(['Refresh the list']);
    expect(add.hasAttribute('aria-describedby')).toBe(false);

    jest.useRealTimers();
  });
});
