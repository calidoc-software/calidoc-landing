export { DoctorAvatar } from "./components/DoctorAvatar";
export { DoctorResults } from "./components/DoctorResults";
export { DoctorSearch, type SearchOption } from "./components/DoctorSearch";
export {
  SearchFiltersProvider,
  StaticSearchFiltersProvider,
} from "./components/SearchFiltersProvider";
export { SearchSummary } from "./components/SearchSummary";
export {
  DEFAULT_DEPARTMENT_SLUG,
  type DoctorSearchQuery,
  doctorSearchHref,
  doctorSearchTitle,
  type Modality,
  resolveSearchPath,
} from "./lib/doctor-search";
export { formatPrice } from "./lib/format";
export {
  isIndexableSearch,
  popularSearchSegments,
  searchCanonicalPath,
  searchSeoDescription,
  searchSeoTitle,
  searchStructuredData,
} from "./lib/search-seo";
export type { Department, DoctorListItem, DoctorPage, Money } from "./types";
