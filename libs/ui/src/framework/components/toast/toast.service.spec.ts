import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { Toast, TOAST_MAX_VISIBLE } from './toast.models';
import { ToastService } from './toast.service';

describe(ToastService.name, () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const ids = (): number[] => service.toasts().map((toast: Toast) => toast.id);

  async function rendered(): Promise<HTMLElement[]> {
    await TestBed.inject(ApplicationRef).whenStable();
    return Array.from(document.querySelectorAll<HTMLElement>('framework-toast'));
  }

  describe('state', () => {
    it('adds a toast with the intent of the shortcut and returns its id', () => {
      const id: number = service.success('Saved');

      expect(service.toasts()).toEqual([expect.objectContaining({ id, intent: 'success', message: 'Saved' })]);
    });

    it('defaults to info', () => {
      service.show({ message: 'Hello' });

      expect(service.toasts()[0].intent).toBe('info');
    });

    it('dismisses one toast by id and leaves the others', () => {
      const first: number = service.info('One');
      const second: number = service.info('Two');

      service.dismiss(first);

      expect(ids()).toEqual([second]);
    });

    it('dismisses every toast', () => {
      service.info('One');
      service.error('Two');

      service.dismissAll();

      expect(service.toasts()).toEqual([]);
    });

    it(`keeps at most ${TOAST_MAX_VISIBLE} toasts and drops the oldest`, () => {
      const created: number[] = Array.from({ length: TOAST_MAX_VISIBLE + 2 }, (_: unknown, i: number) =>
        service.info(`Toast ${i}`),
      );

      expect(ids()).toEqual(created.slice(2));
    });
  });

  describe('timers', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    it('closes a success toast after its default duration', () => {
      service.success('Saved');

      jest.advanceTimersByTime(4999);
      expect(service.toasts().length).toBe(1);

      jest.advanceTimersByTime(1);
      expect(service.toasts()).toEqual([]);
    });

    it('honours a custom duration', () => {
      service.warning('Careful', { duration: 1000 });

      jest.advanceTimersByTime(1000);

      expect(service.toasts()).toEqual([]);
    });

    it('keeps an error until it is dismissed', () => {
      const id: number = service.error('Export failed');

      jest.advanceTimersByTime(60_000);
      expect(ids()).toEqual([id]);

      service.dismiss(id);
      expect(service.toasts()).toEqual([]);
    });

    it('lets an error close by itself when given a duration', () => {
      service.error('Export failed', { duration: 2000 });

      jest.advanceTimersByTime(2000);

      expect(service.toasts()).toEqual([]);
    });

    it('keeps a toast with duration 0', () => {
      service.success('Saved', { duration: 0 });

      jest.advanceTimersByTime(60_000);

      expect(service.toasts().length).toBe(1);
    });

    it('stops the countdown while paused and resumes with the time left', () => {
      const id: number = service.info('Hello', { duration: 3000 });

      jest.advanceTimersByTime(1000);
      service.pause(id);
      jest.advanceTimersByTime(10_000);
      expect(ids()).toEqual([id]);

      service.resume(id);
      jest.advanceTimersByTime(1999);
      expect(ids()).toEqual([id]);

      jest.advanceTimersByTime(1);
      expect(service.toasts()).toEqual([]);
    });
  });

  describe('rendering', () => {
    it('renders the container on first use, newest at the bottom', async () => {
      expect(await rendered()).toEqual([]);

      service.success('First');
      service.info('Second');

      const toasts: HTMLElement[] = await rendered();
      expect(toasts.map((el: HTMLElement) => el.querySelector('.toast-message')?.textContent?.trim())).toEqual([
        'First',
        'Second',
      ]);
    });

    it('announces a toast politely, and an error assertively', async () => {
      const announce: jest.SpyInstance = jest
        .spyOn(TestBed.inject(LiveAnnouncer), 'announce')
        .mockResolvedValue(undefined);

      service.success('Saved');
      await Promise.resolve();
      service.error('Failed', { title: 'Export' });
      await Promise.resolve();

      expect(announce.mock.calls).toEqual([
        ['Saved', 'polite'],
        ['Export. Failed', 'assertive'],
      ]);
    });

    it('reads toasts shown together as one announcement, so none is lost', async () => {
      const announce: jest.SpyInstance = jest
        .spyOn(TestBed.inject(LiveAnnouncer), 'announce')
        .mockResolvedValue(undefined);

      service.success('Saved');
      service.warning('Careful');
      service.error('Failed');
      await Promise.resolve();

      expect(announce.mock.calls).toEqual([['Saved Careful Failed', 'assertive']]);
    });

    it('announces the translated text', async () => {
      const translate: TranslateService = TestBed.inject(TranslateService);
      translate.setTranslation('en', { Deleted: '{{ count }} records deleted' });
      translate.use('en');
      const announce: jest.SpyInstance = jest
        .spyOn(TestBed.inject(LiveAnnouncer), 'announce')
        .mockResolvedValue(undefined);

      service.success('Deleted', { params: { count: 3 } });
      await Promise.resolve();

      expect(announce).toHaveBeenCalledWith('3 records deleted', 'polite');
    });

    it('translates the message with its params', async () => {
      const translate: TranslateService = TestBed.inject(TranslateService);
      translate.setTranslation('en', { Deleted: '{{ count }} records deleted' });
      translate.use('en');

      service.success('Deleted', { params: { count: 3 } });

      const [toast] = await rendered();
      expect(toast.querySelector('.toast-message')?.textContent?.trim()).toBe('3 records deleted');
    });

    it('removes a toast when its close button is pressed', async () => {
      service.error('Failed');
      const [toast] = await rendered();

      toast.querySelector<HTMLButtonElement>('button.toast-close')?.click();

      expect(service.toasts()).toEqual([]);
      expect(await rendered()).toEqual([]);
    });

    it('pauses the countdown while the pointer is over the toast', async () => {
      const pause: jest.SpyInstance = jest.spyOn(service, 'pause');
      const resume: jest.SpyInstance = jest.spyOn(service, 'resume');
      const id: number = service.success('Saved');
      const [toast] = await rendered();

      toast.dispatchEvent(new MouseEvent('mouseenter'));
      expect(pause).toHaveBeenCalledWith(id);

      toast.dispatchEvent(new MouseEvent('mouseleave'));
      expect(resume).toHaveBeenCalledWith(id);
    });
  });
});
