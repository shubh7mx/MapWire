/** Material Icons codepoint and marker colour for each POI category. */
export const POI_GROUPS = [
  ['food', 0xe56c, '#E8710A'],
  ['shop', 0xe8cc, '#4285F4'],
  ['lodging', 0xe53a, '#C2185B'],
  ['fuel', 0xe546, '#1967D2'],
  ['parking', 0xe54f, '#1A73E8'],
  ['park', 0xea63, '#188038'],
  ['health', 0xe548, '#D93025'],
  ['edu', 0xe80c, '#00897B'],
  ['civic', 0xe84f, '#5F6368'],
  ['culture', 0xea36, '#9334E6'],
  ['sport', 0xeb43, '#E37400'],
  ['transit', 0xe530, '#1A73E8'],
  ['default', 0xe55f, '#5F6368'],
];

/** OpenMapTiles poi class values grouped by marker category. */
export const POI_CLASS_GROUPS = {
  food: ['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'food_court', 'ice_cream', 'bakery', 'food', 'beer', 'deli', 'confectionery'],
  shop: ['shop', 'grocery', 'supermarket', 'convenience', 'clothing_store', 'mall', 'department_store', 'jewelry', 'gift', 'books', 'furniture', 'hardware', 'florist', 'mobile_phone', 'optician', 'hairdresser', 'laundry', 'butcher', 'greengrocer', 'marketplace', 'car', 'bicycle', 'outdoor', 'chemist', 'shoes', 'toys'],
  lodging: ['lodging'],
  fuel: ['fuel'],
  parking: ['parking', 'bicycle_parking'],
  park: ['park', 'garden', 'nature_reserve', 'golf', 'pitch', 'playground', 'dog_park', 'picnic_site'],
  health: ['hospital', 'pharmacy', 'doctors', 'dentist', 'veterinary', 'clinic'],
  edu: ['school', 'college', 'university', 'library', 'kindergarten'],
  civic: ['bank', 'atm', 'post', 'police', 'fire_station', 'town_hall', 'courthouse', 'place_of_worship', 'cemetery', 'community_centre'],
  culture: ['museum', 'art_gallery', 'cinema', 'theatre', 'attraction', 'gallery', 'information', 'artwork', 'viewpoint', 'aquarium', 'zoo'],
  sport: ['stadium', 'sports', 'sports_centre', 'fitness_centre', 'swimming_pool'],
  transit: ['bus', 'railway', 'aerodrome', 'station', 'subway', 'tram', 'ferry_terminal', 'airport'],
};

const definition = (group) => POI_GROUPS.find(([name]) => name === group) ?? POI_GROUPS.at(-1);

function towardWhite(hex, amount) {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift) => {
    const original = (value >> shift) & 255;
    return Math.round(original + (255 - original) * amount);
  };
  return '#' + [16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function poiLabelColor(group, dark) {
  const base = definition(group)[2];
  return dark ? towardWhite(base, 0.55) : base;
}

export function poiMarkerId(group) {
  return 'mapwire-poi-' + group;
}
