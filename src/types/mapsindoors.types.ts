// mapsindoors.types.ts

/**
 * Coordinate array in GeoJSON format [longitude, latitude]
 */
export type Coordinates = [number, number];

/**
 * GeoJSON Point geometry
 */
export interface Point {
  type: "Point";
  coordinates: Coordinates;
}

/**
 * GeoJSON Polygon geometry
 */
export interface Polygon {
  type: "Polygon";
  coordinates: Coordinates[][];
  /** Bounding box [minLng, minLat, maxLng, maxLat] */
  bbox?: [number, number, number, number];
}

/**
 * Location properties containing all metadata
 */
export interface LocationProperties {
  /** Display name of the location */
  name: string;

  /** Optional description */
  description?: string;

  /** Floor index/level */
  floor: number;

  /** Floor name (e.g., "Ground Floor", "1st Floor") */
  floorName?: string;

  /** Building identifier */
  building?: string;

  /** Building name */
  buildingName?: string;

  /** Venue identifier */
  venue?: string;

  /** Venue name */
  venueName?: string;

  /** Location type (e.g., "room", "poi", "area") */
  type?: string;

  /** Array of location types */
  types?: string[];

  /** Location category */
  category?: string;

  /** Array of categories */
  categories?: string[];

  /** External ID */
  externalId?: string;

  /** Active from timestamp */
  activeFrom?: string;

  /** Active to timestamp */
  activeTo?: string;

  /** Contact information */
  contact?: {
    email?: string;
    phone?: string;
    website?: string;
  };

  /** Image URL */
  imageUrl?: string;

  /** Anchor point (center point of the location) */
  anchor: Point;

  /** Location aliases/alternative names */
  aliases?: string[];

  /** Custom fields/properties */
  fields?: Record<string, any>;

  /** Restrictions */
  restrictions?: string[];

  /** Display rules */
  displayRule?: {
    visible?: boolean;
    iconUrl?: string;
    labelTemplate?: string;
    zoomFrom?: number;
    zoomTo?: number;
  };
}

/**
 * MapsIndoors Location object
 */
export interface Location {
  /** Unique location identifier */
  id: string;

  /** Location properties */
  properties: LocationProperties;

  /** GeoJSON geometry (usually Point or Polygon) */
  geometry: Point | Polygon;

  /** GeoJSON type */
  type: "Feature";
}

/**
 * Search parameters for location queries
 */
export interface LocationSearchParameters {
  /** Search query string */
  q?: string;

  /** Venue name or ID to filter by */
  venue?: string;

  /** Building ID to filter by */
  building?: string;

  /** Floor index to filter by */
  floor?: number;

  /** Location types to filter by */
  types?: string[];

  /** Categories to filter by */
  categories?: string[];

  /** Maximum number of results */
  take?: number;

  /** Number of results to skip (pagination) */
  skip?: number;

  /** Sort order */
  orderBy?: string;

  /** Geographic bounds to search within */
  near?: {
    lat: number;
    lng: number;
    radius?: number;
  };
}

/**
 * Lat/Lng coordinate object
 */
export interface LatLngLiteral {
  lat: number;
  lng: number;
  floor?: number;
}

/**
 * Route leg step
 */
export interface RouteStep {
  /** Step geometry */
  geometry: Point | Polygon;

  /** Distance in meters */
  distance: number;

  /** Duration in seconds */
  duration: number;

  /** Travel mode */
  travelMode?: string;

  /** Highway type */
  highway?: string;

  /** Instructions */
  maneuver?: string;

  /** Step instruction text */
  instructions?: string;

  /** Floor level */
  floor?: number;

  /** Starting point */
  start_location?: LatLngLiteral;

  /** Ending point */
  end_location?: LatLngLiteral;
}

/**
 * Route leg (portion of route between waypoints)
 */
export interface RouteLeg {
  /** Array of steps in this leg */
  steps: RouteStep[];

  /** Total distance in meters */
  distance: number;

  /** Total duration in seconds */
  duration: number;

  /** Starting location */
  start_location?: LatLngLiteral;

  /** Ending location */
  end_location?: LatLngLiteral;

  /** Starting address */
  start_address?: string;

  /** Ending address */
  end_address?: string;
}

/**
 * Complete route object
 */
export interface Route {
  /** Array of legs */
  legs: RouteLeg[];

  /** Total distance in meters */
  distance?: number;

  /** Total duration in seconds */
  duration?: number;

  /** Route summary */
  summary?: string;

  /** Route bounds */
  bounds?: {
    northeast: LatLngLiteral;
    southwest: LatLngLiteral;
  };
}

/**
 * Directions request parameters
 */
export interface DirectionsRequest {
  /** Starting point */
  origin: LatLngLiteral;

  /** Ending point */
  destination: LatLngLiteral;

  /** Intermediate waypoints */
  waypoints?: LatLngLiteral[];

  /** Travel mode */
  travelMode?: "walking" | "bicycling" | "driving" | "transit";

  /** Avoid certain route features */
  avoid?: ("stairs" | "elevators" | "escalators")[];
}

/**
 * Venue object
 */
export interface Venue {
  /** Venue ID */
  id: string;

  /** Venue name */
  name: string;

  /** Venue geometry */
  geometry?: Point | Polygon;

  /** Default floor */
  defaultFloor?: number;

  /** Venue anchor point */
  anchor?: Point;

  /** Additional properties */
  [key: string]: any;
}

/**
 * Building object
 */
export interface Building {
  /** Building ID */
  id: string;

  /** Building name */
  name: string;

  /** Venue ID */
  venueId: string;

  /** Building geometry */
  geometry?: Point | Polygon;

  /** Default floor */
  defaultFloor?: number;

  /** Building anchor point */
  anchor?: Point;

  /** Floor indices available in this building */
  floors?: number[];

  /** Additional properties */
  [key: string]: any;
}

/**
 * Floor information
 */
export interface Floor {
  /** Floor index */
  floorIndex: number;

  /** Floor name */
  name: string;

  /** Building ID */
  buildingId?: string;

  /** Additional properties */
  [key: string]: any;
}
