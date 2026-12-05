import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { ToastComponent } from './toast.component';
import { Toast } from './toast.models';

@Component({
  imports: [ToastComponent],
  template: `<framework-toast [toast]="toast()" (closed)="closes = closes + 1" (pausedChange)="paused.push($event)" />`,
})
class HostComponent {
  public closes = 0;
  public readonly paused: boolean[] = [];
  public readonly toast: WritableSignal<Toast> = signal<Toast>({
    duration: 5000,
    id: 1,
    intent: 'success',
    message: 'Saved',
  });
}

describe(ToastComponent.name, () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent], providers: [provideTranslateService()] });
    const translate: TranslateService = TestBed.inject(TranslateService);
    translate.setTranslation('en', { 'Toast-Close': 'Close notification' });
    translate.use('en');

    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    element = fixture.nativeElement.querySelector('framework-toast');
  });

  it('shows the message, the intent icon and a named close button', () => {
    expect(element.querySelector('.toast-message')?.textContent?.trim()).toBe('Saved');
    expect(element.querySelector('.toast-icon')?.classList).toContain('fa-circle-check');
    expect(element.querySelector('button.toast-close')?.getAttribute('aria-label')).toBe('Close notification');
    expect(element.querySelector('.toast-title')).toBeNull();
  });

  it('shows the title when there is one', async () => {
    fixture.componentInstance.toast.update((toast: Toast) => ({ ...toast, title: 'Done' }));
    await fixture.whenStable();

    expect(element.querySelector('.toast-title')?.textContent?.trim()).toBe('Done');
  });

  it('is a polite status for success and an alert for error', async () => {
    expect(element.getAttribute('role')).toBe('status');
    expect(element.getAttribute('aria-live')).toBe('polite');

    fixture.componentInstance.toast.update((toast: Toast) => ({ ...toast, intent: 'error' }));
    await fixture.whenStable();

    expect(element.getAttribute('role')).toBe('alert');
    expect(element.getAttribute('aria-live')).toBe('assertive');
    expect(element.getAttribute('data-intent')).toBe('error');
  });

  it('emits closed when the close button is pressed', () => {
    element.querySelector<HTMLButtonElement>('button.toast-close')?.click();

    expect(fixture.componentInstance.closes).toBe(1);
  });

  it('reports a pause while hovered or focused, and a resume only when both have left', () => {
    const button: HTMLButtonElement = element.querySelector('button.toast-close') as HTMLButtonElement;

    element.dispatchEvent(new MouseEvent('mouseenter'));
    button.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('mouseleave'));
    expect(fixture.componentInstance.paused).toEqual([true]);

    button.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    expect(fixture.componentInstance.paused).toEqual([true, false]);
  });

  it('stays paused when focus moves inside the toast', () => {
    const button: HTMLButtonElement = element.querySelector('button.toast-close') as HTMLButtonElement;
    element.dispatchEvent(new FocusEvent('focusin'));

    element.dispatchEvent(new FocusEvent('focusout', { relatedTarget: button }));

    expect(fixture.componentInstance.paused).toEqual([true]);
  });
});
