/* The default export of `i18n-iso-3166-2/names/<language>`. */
export interface LocaleData {
  locale: string;
  names: Record<string, string>;
}

export interface GetNamesOptions {
  /* ISO 3166-1 alpha-2 country code, such as `DK`. */
  country?: string;
}

/* Makes one language available. Pass the default export of `i18n-iso-3166-2/names/<language>`. */
export function registerLocale(data: LocaleData): void;

/* Returns the display name of a subdivision code in a registered language, or undefined. */
export function getName(code: string, locale: string): string | undefined;

/* Returns every name of a registered language as { code: name }, or only those of one country. */
export function getNames(locale: string, options?: GetNamesOptions): Record<string, string>;

/* Lists the languages registered so far. */
export function getRegisteredLocales(): string[];
