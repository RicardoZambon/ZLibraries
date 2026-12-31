import { Component, signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { Subject } from 'rxjs';
import { OnPushRender, renderUnderOnPush } from '../../../testing';
import { ICatalogEntry, ICatalogResult } from '../../models';
import { CatalogService, FormService } from '../../services';
import { CatalogSelectComponent } from './catalog-select.component';

const FRUITS: ICatalogEntry[] = [
  { display: 'Apple', value: 1 },
  { display: 'Banana', value: 2 },
  { display: 'Cherry', value: 3 },
];
const ALL: string[] = FRUITS.map((entry: ICatalogEntry) => entry.display);

/** Longer than the 500 ms the field waits after the last key before it searches. */
const SEARCH_DELAY = 550;

@Component({
  imports: [CatalogSelectComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-catalog-select
        controlName="fruit"
        displayControlName="fruitName"
        [clearable]="clearable()"
        [entriesList]="entries"
      ></lib-catalog-select>
    </form>
  `,
})
class CatalogSelectHostComponent {
  public readonly clearable: WritableSignal<boolean> = signal(true);
  public readonly entries: ICatalogEntry[] = FRUITS;
  public readonly form: FormGroup = new FormGroup({
    fruit: new FormControl<number | null>(null),
    fruitName: new FormControl<string>(''),
  });
}

@Component({
  selector: 'lib-remote-host',
  imports: [CatalogSelectComponent, ReactiveFormsModule],
  providers: [FormService],
  template: `
    <form [formGroup]="form">
      <lib-catalog-select
        controlName="fruit"
        displayControlName="fruitName"
        searchEndpoint="/fruits"
      ></lib-catalog-select>
    </form>
  `,
})
class RemoteCatalogSelectHostComponent extends CatalogSelectHostComponent {}

describe(`${CatalogSelectComponent.name} under an OnPush ancestor`, () => {
  let render: OnPushRender<CatalogSelectHostComponent>;
  let answers: Subject<ICatalogResult>[];
  let search: jest.Mock;

  const input = (): HTMLInputElement => render.element.querySelector('input')!;
  const clearButton = (): HTMLButtonElement | null => render.element.querySelector('.clear-button');
  const options = (): HTMLElement[] => Array.from(document.querySelectorAll<HTMLElement>('.dropdown-item'));
  const names = (): string[] => options().map((option: HTMLElement) => option.textContent!.trim());
  const wait = (ms: number): Promise<void> => new Promise((resolve: () => void) => setTimeout(resolve, ms));

  async function start(type: new () => CatalogSelectHostComponent = CatalogSelectHostComponent): Promise<void> {
    render = renderUnderOnPush(type);
    await render.fixture.whenStable();
  }

  async function open(): Promise<void> {
    input().focus();
    input().click();
    await render.fixture.whenStable();
  }

  async function type(text: string, delay: number = SEARCH_DELAY): Promise<void> {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await wait(delay);
    await render.fixture.whenStable();
  }

  async function pick(name: string): Promise<void> {
    options()
      .find((option: HTMLElement) => option.textContent!.trim() === name)!
      .click();
    await render.fixture.whenStable();
  }

  async function answer(entries: ICatalogEntry[], shouldUseCriteria = false): Promise<void> {
    answers[answers.length - 1].next({ entries, shouldUseCriteria });
    await render.fixture.whenStable();
  }

  beforeEach(() => {
    // jsdom has no layout, so it does not implement scrolling.
    Element.prototype.scrollIntoView = jest.fn();
    answers = [];
    search = jest.fn(() => {
      answers.push(new Subject<ICatalogResult>());
      return answers[answers.length - 1];
    });
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [{ provide: CatalogService, useValue: { search } }],
    });
  });

  describe('the list after a search', () => {
    it('is narrowed by the text, and full again once an entry is chosen', async () => {
      await start();
      await open();
      await type('ban');
      expect(names()).toEqual(['Banana']);

      await pick('Banana');
      await open();

      expect(input().value).toBe('Banana');
      expect(names()).toEqual(ALL);
    });

    it('is full again when the typed text was the whole name of the entry', async () => {
      await start();
      await open();
      await type('Banana');
      await pick('Banana');
      await open();

      expect(names()).toEqual(ALL);
    });

    it('stays full when the entry is chosen before the search runs', async () => {
      await start();
      await open();
      await type('ban', 0);
      await pick('Banana');
      await open();
      await wait(SEARCH_DELAY);
      await render.fixture.whenStable();

      expect(names()).toEqual(ALL);
    });

    it('is full again after the clear button', async () => {
      await start();
      render.component.form.get('fruit')!.setValue(1);
      await open();
      await type('ban');
      clearButton()!.click();
      await render.fixture.whenStable();

      expect(names()).toEqual(ALL);
    });

    it('is full again after the form is reset', async () => {
      await start();
      await open();
      await type('ban');
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      input().blur();
      render.component.form.reset();
      await open();

      expect(names()).toEqual(ALL);
    });

    it('searches again when the same text is typed after a choice', async () => {
      await start();
      await open();
      await type('ban');
      await pick('Banana');
      await open();
      await type('ban');

      expect(names()).toEqual(['Banana']);
    });

    it('stays narrowed while the typed text is still in the field', async () => {
      await start();
      await open();
      await type('ban');
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await open();

      expect(input().value).toBe('ban');
      expect(names()).toEqual(['Banana']);
    });

    it('is read again from the endpoint once an entry is chosen', async () => {
      await start(RemoteCatalogSelectHostComponent);
      await answer(FRUITS);
      await open();
      await type('ban');
      await answer([FRUITS[1]]);
      await pick('Banana');
      expect(search).toHaveBeenCalledTimes(2);

      await open();
      expect(search).toHaveBeenCalledTimes(3);
      expect(search.mock.calls[2][2]).toBe('');
      expect(names()).toEqual([]);

      await answer(FRUITS);
      expect(names()).toEqual(ALL);
    });

    // Such an endpoint has no full list to go back to. The entries it found are worth more than none.
    it('keeps the entries it found when the endpoint asks for criteria', async () => {
      await start(RemoteCatalogSelectHostComponent);
      await answer([], true);
      await open();
      await type('ban');
      await answer([FRUITS[1]], true);
      await pick('Banana');
      await open();

      expect(search).toHaveBeenCalledTimes(2);
      expect(names()).toEqual(['Banana']);
    });
  });

  // A dialog around the field listens for Escape on the document.
  it('keeps Escape to itself only while the list is open', async () => {
    const heard: jest.Mock = jest.fn();
    document.addEventListener('keydown', heard);
    const escape = async (): Promise<void> => {
      input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      await render.fixture.whenStable();
    };

    await start();
    document.body.append(render.fixture.nativeElement);
    await open();
    await escape();
    expect(options()).toEqual([]);
    expect(heard).not.toHaveBeenCalled();

    await escape();
    expect(heard).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', heard);
  });

  describe('the clear button', () => {
    it('follows a value the form sets and resets', async () => {
      await start();
      expect(clearButton()).toBeNull();

      render.component.form.get('fruit')!.setValue(2);
      await render.fixture.whenStable();
      expect(clearButton()).not.toBeNull();

      render.component.form.reset();
      await render.fixture.whenStable();
      expect(clearButton()).toBeNull();
    });

    it('follows the form being disabled and enabled', async () => {
      await start();
      render.component.form.get('fruit')!.setValue(2);
      render.component.form.disable();
      await render.fixture.whenStable();
      expect(clearButton()).toBeNull();

      render.component.form.enable();
      await render.fixture.whenStable();
      expect(clearButton()).not.toBeNull();
    });

    it('is left out when the field is not clearable', async () => {
      await start();
      render.component.form.get('fruit')!.setValue(2);
      render.component.clearable.set(false);
      await render.fixture.whenStable();

      expect(input().value).toBe('Banana');
      expect(clearButton()).toBeNull();
    });
  });
});
