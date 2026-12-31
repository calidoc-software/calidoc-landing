import "server-only";

export {
  type BookingLocation,
  getBookingDoctor,
  getBookingLocation,
  isSlotAvailable,
} from "./api/booking-doctor";
export { getFirstDoctorsPage } from "./api/first-doctors-page";
export { getDepartments } from "./api/get-departments";
