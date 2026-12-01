import { deleteBooking } from "@/app/actions/bookings";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { received } from "@/lib/calculations/finance";
import { formatMoney } from "@/lib/money";
import type { Booking } from "@/types/domain";

export function DeleteBooking({ booking, className }: { booking: Booking; className: string }) {
  const paid = received(booking);
  return (
    <ConfirmAction
      action={deleteBooking}
      fields={{ id: booking.id }}
      trigger="Delete"
      triggerClassName={className}
      triggerLabel={`Delete ${booking.title}`}
      title="Delete this booking?"
      confirmLabel="Delete booking"
    >
      <p>
        <strong>{booking.title}</strong> for {booking.clientName} will be removed for good
        {paid > 0 && <>, along with {formatMoney(paid)} of recorded payments</>}.
      </p>
      {paid > 0 && (
        <p className="mt-2">If you kept that money, mark the booking as cancelled instead.</p>
      )}
    </ConfirmAction>
  );
}
