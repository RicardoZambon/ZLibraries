import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SkeletonComponent, SkeletonShape } from './skeleton.component';

@Component({
  imports: [SkeletonComponent],
  template: `<lib-skeleton [shape]="shape()" [lines]="lines()" [width]="width()" [height]="height()"></lib-skeleton>`,
})
class SkeletonHostComponent {
  public readonly shape: WritableSignal<SkeletonShape> = signal('text');
  public readonly lines: WritableSignal<number> = signal(1);
  public readonly width: WritableSignal<string | undefined> = signal(undefined);
  public readonly height: WritableSignal<string | undefined> = signal(undefined);
}

describe('SkeletonComponent', () => {
  let fixture: ComponentFixture<SkeletonHostComponent>;
  let host: SkeletonHostComponent;

  const skeleton = (): HTMLElement => fixture.nativeElement.querySelector('lib-skeleton');
  const lines = (): HTMLElement[] => Array.from(skeleton().querySelectorAll<HTMLElement>('.lib-skeleton-line'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkeletonHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkeletonHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('is hidden from screen readers', () => {
    expect(skeleton().getAttribute('aria-hidden')).toBe('true');
  });

  it('draws one text line by default', () => {
    expect(skeleton().classList).toContain('shape-text');
    expect(lines()).toHaveLength(1);
  });

  it('draws as many text lines as asked', async () => {
    host.lines.set(3);
    await fixture.whenStable();

    expect(lines()).toHaveLength(3);
  });

  it('draws at least one line for a count below one', async () => {
    host.lines.set(0);
    await fixture.whenStable();

    expect(lines()).toHaveLength(1);
  });

  it('applies the height to each text line, not to the whole skeleton', async () => {
    host.lines.set(2);
    host.height.set('1rem');
    await fixture.whenStable();

    expect(lines().map((line: HTMLElement) => line.style.height)).toEqual(['1rem', '1rem']);
    expect(skeleton().style.height).toBe('');
  });

  it('draws a block of the given size with no lines', async () => {
    host.shape.set('block');
    host.width.set('12rem');
    host.height.set('6rem');
    await fixture.whenStable();

    expect(skeleton().classList).toContain('shape-block');
    expect(skeleton().classList).not.toContain('shape-text');
    expect(lines()).toHaveLength(0);
    expect(skeleton().style.width).toBe('12rem');
    expect(skeleton().style.height).toBe('6rem');
  });

  it('draws a circle', async () => {
    host.shape.set('circle');
    host.width.set('3rem');
    await fixture.whenStable();

    expect(skeleton().classList).toContain('shape-circle');
    expect(skeleton().style.width).toBe('3rem');
    expect(lines()).toHaveLength(0);
  });
});
