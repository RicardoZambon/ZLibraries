import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  InputSignal,
  OnInit,
  Signal,
  signal,
  viewChild,
  WritableSignal,
} from '@angular/core';
import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { take, takeUntil } from 'rxjs';
import { FormService } from '../../services';
import { DataGridDataset } from '../../services/datasets/data-grid.dataset';
import { MultiEditorDataset } from '../../services/datasets/multi-editor.dataset';
import { DataGridComponent } from '../data-grid/data-grid.component';
import { FormGroupComponent } from '../form-group/form-group.component';
import { ModalComponent } from '../modal/modal.component';
import { ButtonComponent } from '../button/button.component';

/**
 * A modal for editing many records in one go: a grid of rows on one side and a form for the
 * selected row on the other. Project the form fields as content, bound to `formGroup`; changes
 * are kept per row and saved together through the provided `MultiEditorDataset` on Confirm.
 */
@Component({
  selector: 'lib-multi-editor',
  templateUrl: './multi-editor.component.html',
  styleUrls: ['./multi-editor.component.scss'],
  imports: [ButtonComponent, DataGridComponent, ModalComponent, FormGroupComponent, TranslatePipe],
})
export class MultiEditorComponent extends ModalComponent implements OnInit {
  //#region ViewChilds, Inputs, Outputs
  private readonly modal: Signal<ModalComponent | undefined> = viewChild(ModalComponent);

  /** Text of the button that adds a new row, shown as given. Defaults to `Add row`. */
  public readonly addButtonLabel: InputSignal<string> = input('Add row');
  /**
   * The form the projected fields are bound to. It is filled from the selected row, disabled while
   * no row is selected, and must be valid before the user can move to another row. Required.
   */
  public readonly formGroup: InputSignal<FormGroup<any>> = input.required<FormGroup<any>>();
  /** Text of the button that removes the selected row, shown as given. Defaults to `Remove row`. */
  public readonly removeButtonLabel: InputSignal<string> = input('Remove row');
  /** Shows the button that adds a new row. Defaults to `true`. */
  public readonly showAddButton: InputSignal<boolean> = input(true);
  /** Shows the button that removes the selected row; it appears only while a row is selected. Defaults to `true`. */
  public readonly showDeleteButton: InputSignal<boolean> = input(true);
  //#endregion

  //#region Variables
  protected readonly gridLoading: WritableSignal<boolean> = signal(false);

  private dataGridDataset: DataGridDataset = inject(DataGridDataset);
  private formService: FormService = inject(FormService);
  private multiEditorDataset: MultiEditorDataset = inject(MultiEditorDataset);
  private readonly selectedKey: WritableSignal<string | undefined> = signal(undefined);
  private selectedValue?: any;
  //#endregion

  //#region Properties
  protected get formLoading(): boolean {
    return this.formService.loading;
  }

  protected readonly hasSelectedKey: Signal<boolean> = computed(() => !!this.selectedKey());
  //#endregion

  //#region Constructor and Angular life cycle methods
  constructor() {
    super();
  }

  public override ngOnInit(): void {
    // ModalComponent moves the host to <body> here. Without this call the dialog stays inside the
    // tab panel's stacking context and renders under the navigation.
    super.ngOnInit();

    this.dataGridDataset.loadFinished.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.multiEditorDataset.clearChangedValues();

      this.gridLoading.set(false);
      this.selectedKey.set(undefined);
      this.selectedValue = undefined;
    });

    this.dataGridDataset.selectedRowsChanged.pipe(takeUntil(this.destroy$)).subscribe(() => {
      if (this.gridLoading() || !this.dataGridDataset.hasLoadedRows || !this.dataGridDataset.hasSelectedRows) {
        return;
      }

      if (this.formGroup().disabled) {
        this.formGroup().enable();
      }

      const selectedRowKey: string = this.dataGridDataset.selectedRowKeys[0];
      if (
        !!this.selectedKey() &&
        this.formGroup().enabled &&
        !this.formGroup().valid &&
        this.selectedKey() !== selectedRowKey
      ) {
        // If the form is invalid, need to stay in the same selected row.
        this.dataGridDataset.selectRow(this.selectedKey()!);
        this.formGroup().markAllAsTouched();
      } else {
        this.selectedKey.set(selectedRowKey);
        this.selectedValue = this.dataGridDataset.getRowData(selectedRowKey);
        this.formService.model = this.selectedValue;

        this.formGroup().reset();
        this.formGroup().patchValue(this.selectedValue);
      }
    });

    this.formGroup()
      .valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((_: any) => {
        if (this.selectedKey() && this.formGroup().dirty) {
          this.multiEditorDataset.updateValues(this.selectedKey()!, this.formGroup().getRawValue());
        }
      });

    // Start with an empty form and, since there is no selected row, disable the form.
    this.disableFormQuietly();
  }
  //#endregion

  //#region Event handlers
  protected onDeleteClick(): void {
    if (!this.selectedKey()) {
      return;
    }

    this.multiEditorDataset.removeValue(this.selectedKey()!);

    this.selectedKey.set(undefined);
    this.formGroup().reset({ emitEvent: false });
    this.clearAllFormArrays(this.formGroup());

    this.disableFormQuietly();
  }

  protected onNewClick(): void {
    const fakeNewID: number = (Math.floor(Math.random() * (999999 - 100000)) + 100000) * -1;
    const newModel: any = this.multiEditorDataset.newData(fakeNewID);

    if (newModel) {
      // Read before addNewRow: it stamps the grid's internal key onto the row, so afterwards even a
      // `{}` model reports one own key and the check below would never skip.
      const hasPrefilledValues: boolean = Object.keys(newModel).length > 0;

      this.multiEditorDataset.storeFakeIDGenerated(fakeNewID);

      // `false`: the row is not saved yet, so the API's next block still starts where it did.
      this.dataGridDataset.addNewRow(newModel, false);

      const newKey: string = this.dataGridDataset.loadedKeys![this.dataGridDataset.loadedKeys!.length - 1];

      // Record whatever `newData` pre-filled. `selectRow` below reaches the form through
      // reset() + patchValue(), which leaves it pristine, and the `valueChanges` handler is gated on
      // `formGroup.dirty` — so a row the user never types into is never recorded. Without this, values
      // returned by `newData` show up in the grid but are dropped from the save batch, and adding
      // several rows while only editing the last silently discards the earlier ones.
      //
      // Skipped for a value-less model (`{}`, the blank-row convention) so implementations that
      // pre-fill nothing keep sending nothing for a row that was added and never touched.
      if (hasPrefilledValues) {
        this.multiEditorDataset.updateValues(newKey, newModel);
      }

      this.dataGridDataset.selectRow(newKey);
    }
  }

  protected onSaveClick(): void {
    if (this.selectedKey()) {
      this.formGroup().markAllAsTouched();
    }

    if (!this.selectedKey() || this.formGroup().valid) {
      this.modalProcessing.set(true);
      this.formGroup().disable();

      this.multiEditorDataset
        .saveChanges()
        .pipe(take(1))
        .subscribe({
          next: (_: any) => {
            this.modalProcessing.set(false);
            this.toggleModal();
          },
          error: (e: HttpErrorResponse) => {
            this.modalProcessing.set(false);
            this.formGroup().enable();

            if (e.status === 400 && e.error.errors) {
              this.dataGridDataset.selectRowID(e.error.entityKey);

              this.formService.setValidationErrorsFromHttpResponse(e);
            }
          },
        });
    }
  }
  //#endregion

  //#region Public methods
  /** Closes the modal if it is open, without saving. */
  public override closeModal(): void {
    this.modal()?.closeModal();
  }

  /** Opens or closes the modal. Opening reloads the grid and clears and disables the form. */
  public override toggleModal(): void {
    this.modal()?.toggleModal();

    if (this.modal()?.isOpen()) {
      this.gridLoading.set(true);
      this.dataGridDataset.refresh();

      this.selectedKey.set(undefined);
      this.formGroup().reset({ emitEvent: false });
      this.clearAllFormArrays(this.formGroup());
      this.disableFormQuietly();
    }
  }
  //#endregion

  //#region Private methods
  private clearAllFormArrays(form: FormGroup): void {
    Object.keys(form.controls).forEach((key: string) => {
      const control: AbstractControl | null = form.get(key);
      if (control instanceof FormArray) {
        control.clear({ emitEvent: false });
      }

      // Check for nested FormArrays.
      if (control instanceof FormGroup) {
        this.clearAllFormArrays(control);
      }
    });
  }

  /**
   * Disables the form without telling anything subscribed to its controls, then announces the new
   * status once, from the form itself.
   *
   * The fields in the editor read the form's state from its events. A form disabled without one
   * left them showing inputs for a form that no longer accepted any.
   */
  private disableFormQuietly(): void {
    this.formGroup().disable({ emitEvent: false });
    this.formGroup().updateValueAndValidity({ onlySelf: true });
  }
  //#endregion
}
