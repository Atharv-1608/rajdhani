interface DatabaseError {
  code?: string;
  message: string;
}

/** The tables or function are missing: the migration has not been run. */
export const isSetupError = (error: DatabaseError) =>
  ["PGRST205", "PGRST202", "42P01", "42883"].includes(error.code ?? "");

export const SETUP_MESSAGE =
  "The database is not set up yet. Run the SQL in supabase/migrations in your Supabase project.";

/** A message safe and useful to show the person using the app. */
export function friendlyError(error: DatabaseError): string {
  if (isSetupError(error)) return SETUP_MESSAGE;
  // P0001 is raised deliberately by our own database rules.
  if (error.code === "P0001") return `${error.message}.`;
  console.error("Database error", error.code, error.message);
  return "Something went wrong while saving. Please try again.";
}
