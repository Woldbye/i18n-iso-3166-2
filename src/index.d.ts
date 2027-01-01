/* `short` is the common display name ("Tehran"). `full` keeps the type word where the source has one
   ("Tehran Province"). It is the name as labelled, not an official name. */
export type NameStyle = 'short' | 'full';

/* The default export of `i18n-iso-3166-2/names/<language>`. A code holds its name, or a pair of the
   short and the full name where the two differ. */
export interface LocaleData {
  locale: string;
  names: Record<string, string | readonly [short: string, full: string]>;
}

export interface GetNameOptions {
  /* Defaults to `short`. `full` gives the short name where a code has no longer form. */
  style?: NameStyle;
}

export interface GetNamesOptions extends GetNameOptions {
  /* ISO 3166-1 alpha-2 country code, such as `DK`. */
  country?: string;
  /* Codes to leave out: a list or a set of codes, or an object keyed by code. Pass the default export
     of `i18n-iso-3166-2/withdrawn` to drop the withdrawn ones. */
  exclude?: Iterable<string> | { readonly [code: string]: unknown };
}

/* The languages a name is taken from when a language has none: a language tag, a list tried in
   order, or a map from language to either, with `default` for the rest. */
export type Fallback = string | readonly string[] | { readonly [language: string]: string | readonly string[] };

export interface RegisterOptions {
  /* Defaults to none. A fallback language answers only once it is registered too. */
  fallback?: Fallback;
}

/* Makes several languages available. Pass the default exports of `i18n-iso-3166-2/names/<language>`. */
export function registerLocales(list: readonly LocaleData[], options?: RegisterOptions): void;

/* Makes one language available, with the same options as registerLocales. */
export function registerLocale(data: LocaleData, options?: RegisterOptions): void;

/* Returns the display name of a subdivision code in a registered language, or undefined. */
export function getName(code: string, locale: string, options?: GetNameOptions): string | undefined;

/* Returns every name of a registered language as { code: name }, or only those of one country, and
   without the codes in `options.exclude`. */
export function getNames(locale: string, options?: GetNamesOptions): Record<string, string>;

/* Lists the languages registered so far. */
export function getRegisteredLocales(): string[];
