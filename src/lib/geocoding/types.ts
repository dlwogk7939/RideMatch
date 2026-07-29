export type GeocodingResult = {
  formattedAddress: string;
  latitude: number;
  longitude: number;
  provider: string;
};

export interface GeocodingProvider {
  geocode(address: string): Promise<GeocodingResult>;
}
