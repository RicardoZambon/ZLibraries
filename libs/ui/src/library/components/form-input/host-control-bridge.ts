import { AbstractControl, ControlValueAccessor, FormControl, NgControl } from '@angular/forms';

/**
 * Lets a field component take `[formControl]`, `formControlName` or `[(ngModel)]` on its own tag,
 * outside a form view.
 *
 * The field becomes the value accessor of the directive on its host and keeps an inner control
 * that its own template binds. The inner control carries the value both ways and the disabled
 * state inward. The host control stays the source of truth for validity and touched state.
 *
 * An inner control is needed rather than binding the host's control again: a value typed into a
 * second binding of the same control never reaches `ngModelChange`, so `[(ngModel)]` would not update.
 */
export class HostControlBridge implements ControlValueAccessor {
  /** The control the field's own template binds. */
  public readonly control: FormControl<any> = new FormControl<any>(null);

  // Replaced by the directive on the host while it sets the field up.
  private onChange?: (value: any) => void;
  private onTouched?: () => void;
  /** Set while the host writes in, so that write is not reported back as a user change. */
  private writing = false;

  constructor(private readonly ngControl: NgControl) {
    ngControl.valueAccessor = this;
    // The inner control belongs to the field and dies with it, so this needs no teardown.
    this.control.valueChanges.subscribe((value: any) => {
      if (!this.writing) {
        this.onChange?.(value);
      }
    });
  }

  /** The consumer's control. Null until its directive has set it up. */
  public get host(): AbstractControl | null {
    return this.ngControl.control;
  }

  /** Reports the field as touched to the host control. Call it when the field loses focus. */
  public markAsTouched(): void {
    this.onTouched?.();
  }

  public registerOnChange(fn: (value: any) => void): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.fromHost(() => (isDisabled ? this.control.disable() : this.control.enable()));
  }

  public writeValue(value: any): void {
    this.fromHost(() => this.control.setValue(value));
  }

  private fromHost(write: () => void): void {
    this.writing = true;
    try {
      write();
    } finally {
      this.writing = false;
    }
  }
}
