import "server-only";
import { getSystemSettings } from "../system-settings";

export async function maintenanceApplies(isStaff: boolean): Promise<boolean> {
  return !isStaff && (await getSystemSettings()).maintenanceMode;
}
