import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { DataGridDataset } from '@zambon-dev/ui/library';
import { OnPushRender, renderUnderOnPush } from '@zambon-dev/ui/testing';
import { Observable, of, Subject } from 'rxjs';
import { Tab } from '../../../models';
import { AuthService, TabService } from '../../../services';
import { ButtonOpenRecordComponent } from './button-open-record.component';

/**
 * A list view opens a record on a double click through its Open button: the button listens to the
 * grid's `rowActivated` and navigates the way its own click does. Screens with an Open button get
 * it with no change; the grid's `openOnDoubleClick` setting turns it off.
 *
 * The activation arrives through a Subject the spec controls, after the button first painted.
 */
describe(`${ButtonOpenRecordComponent.name} on a row activated in the grid`, () => {
  let rowActivated: Subject<unknown>;
  let configs: { openOnDoubleClick?: boolean };
  let navigateCurrentTab: jest.Mock;

  beforeEach(() => {
    rowActivated = new Subject<unknown>();
    configs = {};
    navigateCurrentTab = jest.fn();

    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { checkActionsAreAllowed: (): Observable<boolean[]> => of([true]) },
        },
        { provide: TabService, useValue: { navigateCurrentTab } },
        {
          provide: DataGridDataset,
          useValue: {
            get configs(): { openOnDoubleClick?: boolean } {
              return configs;
            },
            getRowID: (key: string): string => key.replace('key-', ''),
            getRowInternalKey: (rowData: { key: string }): string => rowData.key,
            rowActivated,
            selectedRowKeys: [],
            selectedRowsChanged: new Subject<void>(),
          },
        },
      ],
    });

    jest.spyOn(TestBed.inject(Router), 'url', 'get').mockReturnValue('/contracts');
  });

  function lastTab(): Tab {
    return navigateCurrentTab.mock.calls[navigateCurrentTab.mock.calls.length - 1][0];
  }

  it('opens the activated row as the Open button would, with no row selected', async () => {
    const render: OnPushRender<ButtonOpenRecordComponent> = renderUnderOnPush(ButtonOpenRecordComponent);
    await render.fixture.whenStable();

    rowActivated.next({ key: 'key-325' });

    expect(navigateCurrentTab).toHaveBeenCalledTimes(1);
    expect(lastTab().url).toBe('/contracts/325');
    expect(lastTab().entityBaseUrl).toBe('/contracts/325');
  });

  it('builds the path from rootPath and elementPath', async () => {
    const render: OnPushRender<ButtonOpenRecordComponent> = renderUnderOnPush(ButtonOpenRecordComponent, {
      elementPath: 'details',
      rootPath: '/items',
    });
    await render.fixture.whenStable();

    rowActivated.next({ key: 'key-7' });

    expect(lastTab().url).toBe('/items/details/7');
  });

  it('does not open when the grid sets openOnDoubleClick to false', async () => {
    configs.openOnDoubleClick = false;
    const render: OnPushRender<ButtonOpenRecordComponent> = renderUnderOnPush(ButtonOpenRecordComponent);
    await render.fixture.whenStable();

    rowActivated.next({ key: 'key-325' });

    expect(navigateCurrentTab).not.toHaveBeenCalled();
  });

  it('does not open when the button is disabled', async () => {
    const render: OnPushRender<ButtonOpenRecordComponent> = renderUnderOnPush(ButtonOpenRecordComponent, {
      disabled: true,
    });
    await render.fixture.whenStable();

    rowActivated.next({ key: 'key-325' });

    expect(navigateCurrentTab).not.toHaveBeenCalled();
  });
});
