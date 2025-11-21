import { Coordinates } from '../types';

// Haversine formula to calculate distance between two points in km
export const calculateDistance = (coord1: Coordinates, coord2: Coordinates): number => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(coord2.lat - coord1.lat);
  const dLon = deg2rad(coord2.lng - coord1.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(coord1.lat)) * Math.cos(deg2rad(coord2.lat)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return Math.round(d);
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

// Exponential score decay: 5000 points for < 50km, dropping to 0 around 10000km
export const calculateScore = (distanceKm: number): number => {
  if (distanceKm < 0.1) return 5000;
  
  // GeoGuessr-esque formula approximation
  // Max Score 5000. 
  // Let's use a simple exponential decay
  const maxScore = 5000;
  const scale = 2000; // The distance at which score drops significantly
  
  const score = maxScore * Math.exp(-distanceKm / scale);
  
  return Math.round(score);
};
