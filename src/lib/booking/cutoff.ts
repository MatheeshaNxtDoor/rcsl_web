/**
 * Booking modification cutoff.
 *
 * Modifications close 48 hours before the pickup. The saved cart stores
 * the pickup date/time as local Sri Lanka values without an offset, so
 * they are parsed with the fixed +05:30 offset (no DST in Sri Lanka).
 */
export const MODIFY_CUTOFF_MS = 48 * 60 * 60 * 1000;

/**
 * True when the booking can no longer be modified — the pickup is in,
 * less than 48 hours away, or already past.
 */
export function isModificationBlocked(
    pickUpDate: string,
    pickUpTime: string
): boolean {
    const date = String(pickUpDate).slice(0, 10);
    const time = String(pickUpTime);

    const pickUpAt = new Date(`${date}T${time}+05:30`);

    if (Number.isNaN(pickUpAt.getTime())) {
        // Unparseable pickup — treat it as inside the cutoff (blocked).
        return true;
    }

    return pickUpAt.getTime() - Date.now() <= MODIFY_CUTOFF_MS;
}
