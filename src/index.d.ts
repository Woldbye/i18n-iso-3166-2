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
}

/* Makes one language available. Pass the default export of `i18n-iso-3166-2/names/<language>`. */
export function registerLocale(data: LocaleData): void;

/* Returns the display name of a subdivision code in a registered language, or undefined. */
export function getName(code: string, locale: string, options?: GetNameOptions): string | undefined;

/* Returns every name of a registered language as { code: name }, or only those of one country. */
export function getNames(locale: string, options?: GetNamesOptions): Record<string, string>;

/* Lists the languages registered so far. */
export function getRegisteredLocales(): string[];
