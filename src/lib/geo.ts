/** Point dans un MultiPolygon GeoJSON (ray casting), pour un retour immédiat côté navigateur. Le serveur revérifie. */
export function inMultiPolygon(lng: number, lat: number, mp: GeoJSON.MultiPolygon | null): boolean {
  if (!mp) return true;
  return mp.coordinates.some((poly) => {
    const inRing = (ring: GeoJSON.Position[]) => {
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    return inRing(poly[0]) && !poly.slice(1).some(inRing);
  });
}

export const AIN_SEBAA_CENTER: [number, number] = [-7.5420, 33.6030]; // [lng, lat]
export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
