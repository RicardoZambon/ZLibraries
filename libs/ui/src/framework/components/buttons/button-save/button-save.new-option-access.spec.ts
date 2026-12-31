import { inputBinding, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { DataProviderService, FormService, IRibbonButtonOption } from '@zambon-dev/ui/library';
import { Observable, of, Subject } from 'rxjs';
import { AuthService, TabService } from '../../../services';
import { ButtonSaveComponent } from './button-save.component';

/** "Save & New" creates a record, so a page can put it behind the right its New button needs. */
describe('ButtonSaveComponent, access to Save & New', () => {
  let asked: string[][];
  let allowed$: Subject<boolean[]>;
  let newAllowedActions: WritableSignal<string[]>;
  let saveModel: jest.Mock;

  beforeEach(() => {
    asked = [];
    allowed$ = new Subject<boolean[]>();
    newAllowedActions = signal<string[]>(['Customers-Insert']);
    saveModel = jest.fn(() => of({ id: 7 }));

    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            checkActionsAreAllowed: (actions: string[]): Observable<boolean[]> => {
              asked.push(actions);
              return allowed$.asObservable();
            },
          },
        },
        { provide: TabService, useValue: { navigateBackOrCloseActiveTab: jest.fn() } },
        { provide: DataProviderService, useValue: { saveModel, updateModel: jest.fn() } },
        {
          provide: FormService,
          useValue: {
            cancelEdit: jest.fn(),
            disableForm: jest.fn(),
            enableForm: jest.fn(),
            getModelFromForm: () => ({}),
            isEditMode: true,
            isValid: true,
            loading: false,
            markAllAsTouched: jest.fn(),
          },
        },
      ],
    });
  });

  async function render(options?: IRibbonButtonOption[]): Promise<ComponentFixture<ButtonSaveComponent>> {
    const fixture: ComponentFixture<ButtonSaveComponent> = TestBed.createComponent(ButtonSaveComponent, {
      bindings: [
        inputBinding('newAllowedActions', newAllowedActions),
        ...(options ? [inputBinding('options', () => options)] : []),
      ],
    });
    await fixture.whenStable();
    return fixture;
  }

  function newOption(fixture: ComponentFixture<ButtonSaveComponent>): IRibbonButtonOption {
    return fixture.componentInstance.options().find((option: IRibbonButtonOption) => option.id === 'save-and-new')!;
  }

  it('asks for the actions once and stores the answer on Save & New only', async () => {
    const fixture: ComponentFixture<ButtonSaveComponent> = await render();
    expect(asked).toEqual([['Customers-Insert']]);

    allowed$.next([false]);
    await fixture.whenStable();

    expect(asked).toHaveLength(1);
    expect(newOption(fixture).isAccessAllowed).toBe(false);
    expect(
      fixture.componentInstance
        .options()
        .filter((option: IRibbonButtonOption) => option.allowedActions)
        .map((option: IRibbonButtonOption) => option.id),
    ).toEqual(['save-and-new']);
  });

  it('checks nothing without actions, as before', async () => {
    newAllowedActions.set([]);
    const fixture: ComponentFixture<ButtonSaveComponent> = await render();

    expect(asked).toEqual([]);
    expect(newOption(fixture).allowedActions).toBeUndefined();
  });

  it('asks again when the actions change, and stops when they are cleared', async () => {
    const fixture: ComponentFixture<ButtonSaveComponent> = await render();
    allowed$.next([false]);
    newAllowedActions.set(['Customers-Admin']);
    await fixture.whenStable();

    expect(asked).toEqual([['Customers-Insert'], ['Customers-Admin']]);
    expect(newOption(fixture).isAccessAllowed).toBeUndefined();

    newAllowedActions.set([]);
    await fixture.whenStable();
    expect(newOption(fixture).allowedActions).toEqual([]);
    expect(asked).toHaveLength(2);
  });

  it('keeps the actions an option brings itself', async () => {
    const fixture: ComponentFixture<ButtonSaveComponent> = await render([
      { id: 'save', label: 'Save' },
      { allowedActions: ['Own-Right'], id: 'save-and-new', label: 'Save & New' },
    ]);

    expect(asked).toEqual([['Own-Right']]);
    expect(newOption(fixture).allowedActions).toEqual(['Own-Right']);
  });
});
