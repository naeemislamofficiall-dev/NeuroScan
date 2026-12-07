/** Numeric and string constants. UI text lives in messages.ts. */

export const SESSION_COOKIE_NAME = "neuroscan_session";
export const API_BASE = "/api";

export const SEARCH_DEBOUNCE_MS = 400;
export const SEARCH_MIN_CHARS = 2;
export const PAGE_SIZE = 20;
export const AUDIT_PAGE_SIZE = 50;
export const RECENT_SCANS_LIMIT = 10;

export const MAX_UPLOAD_MB = 20;
export const BYTES_PER_MB = 1024 * 1024;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * BYTES_PER_MB;
export const MIN_IMAGE_SIDE_PX = 128;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png"] as const;
export const ACCEPTED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png"] as const;

export const PASSWORD_MIN_LENGTH = 10;
export const PROCESSING_POLL_MS = 3000;
export const MOCK_PROCESSING_MS = 3000;
export const LOW_SCORE_PERCENT_DIGITS = 0;

export const VIEWER_ZOOM_STEP = 0.25;
export const VIEWER_ZOOM_MIN = 0.5;
export const VIEWER_ZOOM_MAX = 4;
export const VIEWER_DEFAULT_OPACITY = 60;

export const MORNING_END_HOUR = 12;
export const AFTERNOON_END_HOUR = 17;

export const CLASS_KEYS = ["glioma", "meningioma", "pituitary", "no_tumor"] as const;

export const PUBLIC_PATHS = ["/login", "/403", "/404", "/500"] as const;
export const MOCK_FLAG_KEY = "neuroscan_mock_active";
export const MOCK_STORE_KEY = "neuroscan_mock_store";
export const USER_CACHE_KEY = "neuroscan_user";

export const GRAYSCALE_SAMPLE_SIDE_PX = 32;
export const GRAYSCALE_TOLERANCE = 18;
export const SEEN_HASHES_KEY = "neuroscan_seen_hashes";
export const JPEG_MAGIC = [0xff, 0xd8, 0xff] as const;
export const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47] as const;
export const SHA256_ALGORITHM = "SHA-256";
