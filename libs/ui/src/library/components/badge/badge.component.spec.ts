import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BadgeComponent, BadgeIntent } from './badge.component';

@Component({
  imports: [BadgeComponent],
  template: `<lib-badge [intent]="intent()" [icon]="icon()" [dot]="dot()">Active</lib-badge>`,
})
class BadgeHostComponent {
  public readonly intent: WritableSignal<BadgeIntent> = signal('neutral');
  public readonly icon: WritableSignal<string | undefined> = signal(undefined);
  public readonly dot: WritableSignal<boolean> = signal(false);
}

describe('BadgeComponent', () => {
  let fixture: ComponentFixture<BadgeHostComponent>;
  let host: BadgeHostComponent;

  const badge = (): HTMLElement => fixture.nativeElement.querySelector('lib-badge');

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BadgeHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(BadgeHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows the projected text', () => {
    expect(badge().textContent?.trim()).toBe('Active');
  });

  it('is neutral by default, with no icon and no dot', () => {
    expect(badge().classList).toContain('intent-neutral');
    expect(badge().querySelector('i')).toBeNull();
    expect(badge().querySelector('.lib-badge-dot')).toBeNull();
  });

  it('carries the intent as a class so the theme decides the colour', async () => {
    host.intent.set('danger');
    await fixture.whenStable();

    expect(badge().classList).toContain('intent-danger');
    expect(badge().classList).not.toContain('intent-neutral');
    expect(badge().classList).toContain('lib-badge');
  });

  it('shows the icon hidden from screen readers', async () => {
    host.icon.set('fa-solid fa-check');
    await fixture.whenStable();

    const icon: HTMLElement | null = badge().querySelector('i.fa-check');
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows a dot hidden from screen readers when asked', async () => {
    host.dot.set(true);
    await fixture.whenStable();

    const dot: HTMLElement | null = badge().querySelector('.lib-badge-dot');
    expect(dot).not.toBeNull();
    expect(dot?.getAttribute('aria-hidden')).toBe('true');
    expect(badge().classList).toContain('has-dot');
  });
});
