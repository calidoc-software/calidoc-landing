import "server-only";

export {
  type BookingLocation,
  getBookingDoctor,
  getBookingLocation,
  isSlotAvailable,
} from "./api/booking-doctor";
export { getDepartments } from "./api/get-departments";
