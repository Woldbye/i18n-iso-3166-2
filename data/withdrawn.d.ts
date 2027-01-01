/* The codes that are no longer in use, each with the day it ended as YYYY-MM-DD, or null where the
   source has no date. A withdrawn code still has a name. */
declare const withdrawn: { readonly [code: string]: string | null };
export default withdrawn;
