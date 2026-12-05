import { Component } from '@angular/core';
import { SkeletonComponent } from '@zambon-dev/ui/library';

/** The three shapes: lines of text, a block and a circle, at their default and at custom sizes. */
@Component({
  selector: 'example-skeleton-shapes',
  imports: [SkeletonComponent],
  template: `
    <div class="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-4 p-4 max-w-xl text-sm">
      <span>One line</span>
      <lib-skeleton></lib-skeleton>

      <span>Three lines</span>
      <lib-skeleton [lines]="3"></lib-skeleton>

      <span>Thick line, half width</span>
      <lib-skeleton width="50%" height="1rem"></lib-skeleton>

      <span>Block</span>
      <lib-skeleton shape="block"></lib-skeleton>

      <span>Block, 8rem square</span>
      <lib-skeleton shape="block" width="8rem" height="8rem"></lib-skeleton>

      <span>Circles</span>
      <div class="flex items-center gap-3">
        <lib-skeleton shape="circle"></lib-skeleton>
        <lib-skeleton shape="circle" width="4rem"></lib-skeleton>
      </div>
    </div>
  `,
})
export class SkeletonShapesExample {}
