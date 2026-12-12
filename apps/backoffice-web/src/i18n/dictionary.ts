import type { TipStatus } from '@propina/bff-contract';

/** Every user-facing string of the backoffice; one `Dictionary` per locale implements it. */
export interface Dictionary {
  readonly brand: string;
  readonly common: {
    readonly edit: string;
    readonly cancel: string;
    readonly save: string;
    readonly saving: string;
    readonly backToList: string;
    readonly active: string;
    readonly inactive: string;
    readonly saveFailed: string;
    readonly loading: string;
    readonly mainNavigation: string;
  };
  readonly nav: {
    readonly summary: string;
    readonly tips: string;
    readonly staff: string;
    readonly restaurants: string;
  };
  readonly loadError: {
    readonly title: string;
    readonly body: string;
    readonly retry: string;
  };
  readonly pagination: {
    readonly label: string;
    readonly previous: string;
    readonly next: string;
    readonly range: (first: number, last: number, total: number) => string;
  };
  readonly auth: {
    readonly title: string;
    readonly subtitle: string;
    readonly email: string;
    readonly password: string;
    readonly showPassword: string;
    readonly hidePassword: string;
    readonly submit: string;
    readonly submitting: string;
    readonly logout: string;
    readonly loggingOut: string;
    readonly emailRequired: string;
    readonly passwordRequired: string;
    readonly invalidCredentials: string;
    readonly sessionExpired: string;
    readonly loginUnavailable: string;
    readonly tooManyAttempts: (seconds: number) => string;
  };
  readonly restaurants: {
    readonly title: string;
    readonly addTitle: string;
    readonly editTitle: string;
    readonly addShort: string;
    readonly addLong: string;
    readonly create: string;
    readonly emptyTitle: string;
    readonly emptyBody: string;
    readonly notFound: string;
    readonly columns: { readonly name: string; readonly address: string; readonly created: string };
    readonly name: string;
    readonly address: string;
    readonly nameRequired: string;
    readonly addressRequired: string;
  };
  readonly staff: {
    readonly title: string;
    readonly addTitle: string;
    readonly editTitle: string;
    readonly detailTitle: string;
    readonly addShort: string;
    readonly addLong: string;
    readonly create: string;
    readonly needRestaurantTitle: string;
    readonly needRestaurantBody: string;
    readonly createRestaurant: string;
    readonly noMatchTitle: string;
    readonly showAll: string;
    readonly emptyTitle: string;
    readonly notFound: string;
    readonly columns: {
      readonly person: string;
      readonly restaurant: string;
      readonly status: string;
    };
    readonly filters: {
      readonly restaurant: string;
      readonly allRestaurants: string;
      readonly status: string;
      readonly active: string;
      readonly inactive: string;
      readonly all: string;
    };
    readonly form: {
      readonly name: string;
      readonly restaurant: string;
      readonly pickRestaurant: string;
      readonly photo: string;
      readonly photoHelp: string;
      readonly photoFailed: string;
      readonly nameRequired: string;
      readonly restaurantRequired: string;
      readonly restaurantGone: string;
      readonly photoInvalid: string;
    };
    readonly detail: {
      readonly data: string;
      readonly name: string;
      readonly restaurant: string;
      readonly photo: string;
      readonly withPhoto: string;
      readonly initials: string;
      readonly status: string;
      readonly activeText: string;
      readonly inactiveText: string;
      readonly inactiveNotice: string;
    };
    readonly qr: {
      readonly title: string;
      readonly alt: (name: string) => string;
      readonly copyLink: string;
      readonly copied: string;
      readonly downloadPng: string;
      readonly downloadSvg: string;
    };
    readonly activation: {
      readonly deactivate: string;
      readonly deactivating: string;
      readonly reactivate: string;
      readonly reactivating: string;
      readonly confirmTitle: (name: string) => string;
      readonly confirmBody: string;
    };
  };
  readonly tips: {
    readonly title: string;
    readonly status: Readonly<Record<TipStatus, string>>;
    readonly filters: {
      readonly title: string;
      readonly titleWithCount: (count: number) => string;
      readonly restaurant: string;
      readonly allRestaurants: string;
      readonly person: string;
      readonly allPeople: string;
      readonly inactivePerson: (name: string) => string;
      readonly status: string;
      readonly allStatuses: string;
      readonly from: string;
      readonly to: string;
      readonly rangeError: string;
      readonly showResults: string;
      readonly clear: string;
      readonly clearAll: string;
    };
    readonly columns: {
      readonly date: string;
      readonly person: string;
      readonly restaurant: string;
      readonly amount: string;
      readonly status: string;
      readonly message: string;
    };
    readonly fromPayer: (name: string) => string;
    readonly emptyTitle: string;
    readonly emptyBody: string;
    readonly noMatchTitle: string;
    readonly pastEndTitle: string;
    readonly goToLastPage: string;
  };
  readonly summary: {
    readonly title: string;
    readonly period: string;
    readonly presets: {
      readonly 'este-mes': string;
      readonly 'mes-pasado': string;
      readonly 'ultimos-7': string;
      readonly hoy: string;
      readonly elegir: string;
    };
    readonly from: string;
    readonly to: string;
    readonly rangeError: string;
    readonly total: string;
    readonly approvedCount: string;
    readonly emptyTitle: string;
    readonly byRestaurant: string;
    readonly byStaff: string;
    readonly columns: {
      readonly restaurant: string;
      readonly person: string;
      readonly tips: string;
      readonly total: string;
    };
    readonly tipCount: (count: number) => string;
    readonly months: readonly string[];
    readonly of: string;
    readonly until: string;
  };
}
