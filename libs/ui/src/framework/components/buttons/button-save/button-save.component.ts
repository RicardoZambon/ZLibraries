import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, forwardRef, inject, input, InputSignal, Signal, viewChild } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import {
  DataProviderService,
  FormService,
  IRibbonButtonOption,
  RibbonButtonComponent,
  RibbonGroupChild,
} from '@zambon-dev/ui/library';
import { Observable, take, throwError } from 'rxjs';
import { RouteHelper } from '../../../helpers';
import { FRAMEWORK_VIEW_TYPE, FrameworkViewType, ITab, Tab } from '../../../models';
import { TabService } from '../../../services';
import { ErrorModalComponent } from '../../modals/error-modal/error-modal.component';
import { BaseButton } from '../base-button';

/**
 * Ribbon button that validates and saves the current form. Its dropdown offers Save, Save and close,
 * and Save and new. Validation errors from the server go to the form fields; other errors open an
 * error modal.
 */
@Component({
  selector: 'framework-button-save',
  templateUrl: './button-save.component.html',
  imports: [ErrorModalComponent, RibbonButtonComponent],
  providers: [{ provide: RibbonGroupChild, useExisting: forwardRef(() => ButtonSaveComponent) }],
})
export class ButtonSaveComponent extends BaseButton {
  //#region ViewChilds, Inputs, Outputs
  private readonly errorModal: Signal<ErrorModalComponent | undefined> = viewChild(ErrorModalComponent);

  /** Index of the option in `options` that the main button runs. Defaults to `0` (Save). */
  public readonly defaultOption: InputSignal<number> = input(0);

  /**
   * Actions the user needs for "Save & New", which creates a record; one allowed action is enough.
   * Use the same ones as on `framework-button-new`. Defaults to `[]`, which always shows the option.
   * An option that brings its own `allowedActions` keeps them.
   */
  public readonly newAllowedActions: InputSignal<string[]> = input<string[]>([]);
  //#endregion

  //#region Variables
  private dataProviderService: DataProviderService<any> = inject(DataProviderService);
  private formService: FormService = inject(FormService);
  private router: Router = inject(Router);
  private tabService: TabService = inject(TabService);

  /** The value of `newAllowedActions` the option holds, to tell it from one the host set. */
  private appliedNewActions?: string[];
  //#endregion

  //#region Properties
  protected get isFormEditMode(): boolean {
    return this.formService.isEditMode;
  }

  protected get isFormLoading(): boolean {
    return this.formService.loading;
  }
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();

    this.options.set([
      { id: 'save', label: 'Button-Save', icon: 'fa-save' },
      { id: 'save-and-close', label: 'Button-Save-And-Close', icon: 'fa-save' },
      { id: 'save-and-new', label: 'Button-Save-And-New', icon: 'fa-save' },
    ]);
  }

  /** Puts `newAllowedActions` on the option, where the base class checks it like any other. */
  private readonly newOptionAccess = effect(() => {
    const allowedActions: string[] = this.newAllowedActions();
    const option: IRibbonButtonOption | undefined = this.options().find(
      (candidate: IRibbonButtonOption) => candidate.id === 'save-and-new',
    );

    const isSetByHost: boolean =
      option?.allowedActions !== undefined && option.allowedActions !== this.appliedNewActions;
    if (
      !option ||
      isSetByHost ||
      option.allowedActions === allowedActions ||
      (!option.allowedActions && allowedActions.length === 0)
    ) {
      return;
    }

    this.appliedNewActions = allowedActions;
    this.options.set(
      this.options().map((candidate: IRibbonButtonOption) =>
        candidate === option ? { ...option, allowedActions, isAccessAllowed: undefined } : candidate,
      ),
    );
  });
  //#endregion

  //#region Event handlers
  protected onButtonClicked(option?: string): void {
    this.startLoading();

    this.formService.markAllAsTouched();
    if (!this.formService.isValid) {
      this.finishLoading('warning');
      return;
    }

    this.saveModel()
      .pipe(take(1))
      .subscribe({
        next: (model: any) => {
          this.finishLoading('success');
          this.formService.enableForm();
          this.formService.model = model;
          this.formService.cancelEdit();

          // `defaultOption` can point at an option the user may not use; the main button then saves.
          switch (this.isOptionAllowed(option) ? option : 'save') {
            case 'save-and-close':
              this.tabService.navigateBackOrCloseActiveTab();
              break;
            case 'save-and-new': {
              this.dataProviderService.updateModel(model);

              const detailsRoute: ActivatedRouteSnapshot | null = RouteHelper.getRouteByData(
                this.router.routerState.root.snapshot,
                FRAMEWORK_VIEW_TYPE,
                FrameworkViewType.Details,
              );
              const savedEntityUrl = `${RouteHelper.getRouteURL(detailsRoute!.parent!)}/${model.id}`;
              const currentRouteUrl: string = RouteHelper.getRouteURL(detailsRoute!);

              if (currentRouteUrl !== savedEntityUrl) {
                // Router URL differs from saved entity (new entity, or regular save
                // that only used location.replaceState). Redirect to sync the router
                // to /{id} invisibly, then navigate to /new normally. The real second
                // navigation detaches and caches the /{id} component so back-navigation
                // reattaches it instantly without reloading from the server.
                this.tabService.redirectCurrentTab(savedEntityUrl);
                this.tabService.setRouteRedirect(currentRouteUrl, savedEntityUrl);
                this.router.navigateByUrl(savedEntityUrl).then(() => {
                  this.navigateToNew();
                });
              } else {
                // Router is already at /{id}. Navigate to /new directly.
                // The /{id} component is cached by the reuse strategy.
                this.navigateToNew();
              }
              break;
            }
            default: {
              this.dataProviderService.updateModel(model);

              const targetRoute: ActivatedRouteSnapshot | null = RouteHelper.getRouteByData(
                this.router.routerState.root.snapshot,
                FRAMEWORK_VIEW_TYPE,
                FrameworkViewType.Details,
              );
              const url = `${RouteHelper.getRouteURL(targetRoute!.parent!)}/${model.id}`;

              if (!this.tabService.isUrlActive(url)) {
                const currentRoute: string = RouteHelper.getRouteURL(targetRoute!);
                this.tabService.redirectCurrentTab(url);

                // Sync the Angular router to /{id} invisibly. Without this, the router
                // stays at the old URL (e.g., /new) and subsequent navigations to that
                // URL become no-ops (the New button would stop working after Save).
                if (currentRoute !== url) {
                  this.tabService.setRouteRedirect(currentRoute, url);
                  this.router.navigateByUrl(url);
                }
              }
              break;
            }
          }
        },
        error: (e: HttpErrorResponse) => {
          this.finishLoading('warning');
          this.formService.enableForm();

          if (e.status === 400) {
            this.formService.setValidationErrorsFromHttpResponse(e);
          } else {
            let errorMessage = 'Modal-Failed-DefaultMessage';
            if (typeof e.error === 'string') {
              errorMessage = e.error;
            }
            this.errorModal()?.showModal(errorMessage);
          }
        },
        complete: () => {
          this.formService.loading = false;
        },
      });
  }
  //#endregion

  //#region Public methods
  /** Stops the spinner and briefly shows the outcome: `success`, `warning` or `failure`. */
  public override finishLoading(status: 'failure' | 'warning' | 'success'): void {
    super.finishLoading(status);
  }
  //#endregion

  //#region Private methods
  private isOptionAllowed(id?: string): boolean {
    const option: IRibbonButtonOption | undefined = this.options().find(
      (candidate: IRibbonButtonOption) => candidate.id === id,
    );
    return !option?.allowedActions?.length || option.isAccessAllowed === true;
  }

  private navigateToNew(): void {
    const targetRoute: ActivatedRouteSnapshot | null = RouteHelper.getRouteByData(
      this.router.routerState.root.snapshot,
      FRAMEWORK_VIEW_TYPE,
      FrameworkViewType.Details,
    );

    const url: string = targetRoute
      ? RouteHelper.getRouteURL(targetRoute.parent!)
      : RouteHelper.getRouteURL(this.router.routerState.root.snapshot, true);

    const tab: ITab = new Tab({ entityBaseUrl: `${url}/new`, url: `${url}/new` });
    this.tabService.navigateCurrentTab(tab);
  }

  private saveModel(): Observable<any> {
    this.formService.disableForm();
    const model: any = this.formService.getModelFromForm();
    return this.dataProviderService.saveModel(model);
  }
  //#endregion
}
