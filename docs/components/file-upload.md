---
title: File upload
summary: A labelled field to drop or browse for files, with type, size and count limits.
entryPoint: framework
api: [FileUploadComponent]
storybook: framework-file-upload--primary
---

`framework-file-upload` lets the user choose files by dropping them on a zone or by browsing. It
writes the chosen files to a control of the surrounding form and lists them, each with a remove
button. It checks the file type, the size and the count before it adds a file.

The field does no upload. You read the files and send them yourself.

<!-- example: file-upload-basic -->

## Usage

```ts
import { FileUploadComponent } from '@zambon-dev/ui/framework';
import { FormGroupComponent, FormService } from '@zambon-dev/ui/library';
```

```html
<form [formGroup]="form">
  <lib-form-group>
    <framework-file-upload accept=".pdf" controlName="contract" label="Contract"></framework-file-upload>
  </lib-form-group>
</form>
```

```ts
protected readonly form = new FormGroup({
  contract: new FormControl<File | null>(null),
});
```

### What it needs

- A parent `[formGroup]` with the control named by `controlName`.
- A `FormService` provided by the host component, as for every form field.
- The translations of the `@zambon-dev/ui/framework` files, for the prompt, the limits and the
  remove buttons. See [Internationalization](../guides/internationalization.md).

It renders a [form input group](./form-input-group.md), so it fills one row of a
[form group](./form-group.md) and shows `label`, `notes` and `validations` like the other fields.

### One file or several

By default the control holds one `File`, or `null`. A new file replaces the old one.

Set `multiple` to `true` and the control holds a `File[]`. New files are added after the ones
already there. A file already in the list is not added again. Start the control with `[]`.

### Limits

- `accept` takes the format of the native attribute: extensions and MIME types, separated by
  commas, for example `.pdf,image/*`. The field checks dropped files too, which the browser does not.
- `maxFileSize` is the largest size of one file, in bytes.
- `maxFiles` is the most files the field holds when `multiple` is on.

The drop zone shows the limits under the prompt. Sizes are formatted in the app language, read from
the framework translation key `locale`.

<!-- example: file-upload-multiple -->

### Upload progress

Listen to `filesAdded` to start an upload for each new file. Pass the progress back through
`progress`, an object keyed by file name with values from 0 to 100. Each file with an entry shows a
bar. `fileRemoved` tells you when to cancel an upload.

Progress is keyed by name, so two files with the same name share one bar.

<!-- example: file-upload-progress -->

### Browse from another button

Call `browse()` to open the file picker from a button outside the field, such as one in the ribbon:

```html
<framework-button icon="fa-folder-open" label="Choose file" (action)="upload.browse()"></framework-button>
<framework-file-upload #upload controlName="contract" label="Contract"></framework-file-upload>
```

Browsers open the picker only from a user's click. In read-only mode the call does nothing.

### Read-only

When the form is disabled and the `FormService` is not in edit mode, the field shows the file names
and sizes as a list. The drop zone and the remove buttons are hidden. With no file, it shows
"No files."

## Validation

A file that breaks a limit is not added. The field lists it under the drop zone with the reason,
in the application's language, and marks the control as touched:

| Reason     | When                                                   |
| ---------- | ------------------------------------------------------ |
| `fileType` | The file does not match `accept`.                      |
| `fileSize` | The file is larger than `maxFileSize`.                 |
| `maxFiles` | The field is full. Without `multiple`, the limit is 1. |

A file left out sets no error on the control. The value holds only the files that were added, so
there is nothing invalid in it, and an error would keep an optional, empty field invalid with
nothing for the user to remove. The list clears on the next change to the value.

`filesRejected` emits the files left out, with the reason for each, when you need to react in code.

Use `validations` for your own rules. `Validators.required` works as usual: an empty list counts as
empty.

```html
<framework-file-upload
  controlName="attachments"
  [validations]="{ required: 'Attach at least one file' }"
></framework-file-upload>
```

## Accessibility

The drop zone is a `role="button"` in the Tab order. Enter, Space and a click open the browser's
file picker, a real `<input type="file">` kept out of sight. The limits text describes the zone
through `aria-describedby`.

| Key          | Action                       |
| ------------ | ---------------------------- |
| Enter, Space | Opens the file picker.       |
| Tab          | Moves to the remove buttons. |

Each remove button is named after its file, for example "Remove report.pdf". The list of left-out
files is a `role="status"` region, so a screen reader announces it. Each progress bar is a
`progressbar` with its value and a name that includes the file name.

The label has the same limit as in [form input group](./form-input-group.md#accessibility): it is
not linked to the field.

## Theming

The field has no component tokens. The drop zone reads `--color-line-strong`, `--radius-field` and
`--color-content-secondary`; it uses `--state-hover` on hover, and `--color-accent` with
`--state-selected` while files are dragged over it. Errors use `--color-danger`. File rows read
`--color-surface-inset` and `--color-line`, and the progress bar fills with `--color-accent`. See
[Theming](../guides/design-tokens.md).
