import { EventEmitter, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslatePipe } from '@ngx-translate/core';
import { TopBarComponent } from './top-bar.component';

describe(TopBarComponent.name, () => {
  let component: TopBarComponent;

  beforeEach(() => {
    component = Object.create(TopBarComponent.prototype);
    (component as any).logout = new EventEmitter<void>();
  });

  it('emits the logout event when the logout button is clicked', () => {
    const spy: jest.Mock = jest.fn();
    component.logout.subscribe(spy);

    component.onLogoutClick();

    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe(`${TopBarComponent.name} landmark`, () => {
  it('is a header element, which browsers expose as the banner landmark', async () => {
    TestBed.configureTestingModule({ imports: [TopBarComponent], providers: [provideTranslateService()] });
    // The children bring their own services, and none of them matters to the landmark.
    TestBed.overrideComponent(TopBarComponent, { set: { imports: [TranslatePipe], schemas: [NO_ERRORS_SCHEMA] } });
    const fixture: ComponentFixture<TopBarComponent> = TestBed.createComponent(TopBarComponent);
    await fixture.whenStable();

    const headers: NodeListOf<Element> = (<HTMLElement>fixture.nativeElement).querySelectorAll('header');

    expect(headers).toHaveLength(1);
    expect(headers[0].querySelector('shared-brand')).not.toBeNull();
    expect(headers[0].querySelector('shared-user-profile')).not.toBeNull();
  });
});
