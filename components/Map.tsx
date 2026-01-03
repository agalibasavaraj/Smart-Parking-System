import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { ParkingLocation, ParkingCategory } from '../types';
import * as L from 'leaflet';

interface ParkingMapProps {
  center: [number, number];
  zoom: number;
  locations: ParkingLocation[];
  onMarkerClick: (spot: ParkingLocation) => void;
  userLocation: [number, number] | null;
}

const getAvailabilityColor = (available: number, total: number): string => {
  const percentage = total > 0 ? (available / total) * 100 : 0;
  if (percentage > 25) {
    return '#10b981'; // emerald-500 (High availability)
  }
  if (percentage > 10) {
    return '#f59e0b'; // amber-500 (Medium availability)
  }
  return '#ef4444'; // red-500 (Low availability)
};

const categoryIconPaths: { [key in ParkingCategory]: string } = {
  [ParkingCategory.Mall]: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.16"/>',
  [ParkingCategory.Office]: '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
  [ParkingCategory.Theater]: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.6 3.1 3.9"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  [ParkingCategory.Public]: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
};

const createCustomIcon = (spot: ParkingLocation, isActive: boolean) => {
  const { availableSlots, totalSlots, category } = spot;
  const availabilityColor = getAvailabilityColor(availableSlots, totalSlots);
  const iconPath = categoryIconPaths[category];
  
  return new L.DivIcon({
    html: `<div class="relative">
      <svg viewBox="0 0 24 24" width="36" height="36" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#4b5563" stroke="#1f2937" stroke-width="1"/>
        <g transform="translate(6, 3.5) scale(0.5)" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          ${iconPath}
        </g>
      </svg>
      <div style="background-color: ${availabilityColor};" class="absolute top-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-gray-900 ring-1 ring-gray-500"></div>
      </div>`,
    className: isActive ? 'marker-bounce' : '',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });
};

const userLocationIcon = new L.DivIcon({
    html: `
        <div class="relative flex items-center justify-center w-6 h-6">
            <div class="absolute w-full h-full bg-blue-500 rounded-full animate-ping opacity-75"></div>
            <div class="relative w-4 h-4 bg-blue-400 rounded-full border-2 border-white"></div>
        </div>
    `,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
});

const MapUpdater: React.FC<{ center: [number, number], zoom: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, {
      animate: true,
      duration: 1.5
    });
  }, [center, zoom, map]);
  return null;
};

const ParkingMap: React.FC<ParkingMapProps> = ({ center, zoom, locations, onMarkerClick, userLocation }) => {
  const [activeMarkerId, setActiveMarkerId] = useState<number | null>(null);

  const handleNavigate = (destination: [number, number]) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const url = `https://www.google.com/maps/dir/${latitude},${longitude}/${destination[0]},${destination[1]}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        },
        (error) => {
          console.error("Error getting current location for navigation:", error);
          const url = `https://www.google.com/maps/dir/?api=1&destination=${destination[0]},${destination[1]}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      );
    } else {
      console.warn("Geolocation is not supported by this browser.");
      const url = `https://www.google.com/maps/dir/?api=1&destination=${destination[0]},${destination[1]}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={true}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      <MapUpdater center={center} zoom={zoom} />
      {locations.map(loc => {
        const isActive = activeMarkerId === loc.id;
        const icon = createCustomIcon(loc, isActive);

        return (
          <Marker
            key={loc.id}
            position={loc.coords}
            icon={icon}
            eventHandlers={{
              click: () => {
                setActiveMarkerId(isActive ? null : loc.id);
              },
            }}
          >
            <Popup onClose={() => setActiveMarkerId(null)}>
              <div className="text-sm">
                  <h3 className="font-bold text-base mb-1">{loc.name}</h3>
                  <p className="text-gray-300">{loc.category}</p>
                  <p className="text-gray-300">Availability: <span className="font-semibold text-amber-400">{loc.availableSlots} / {loc.totalSlots} slots</span></p>
                  <p className="text-gray-300">Price: <span className="font-semibold text-emerald-400">₹{loc.pricePerHour}/hr</span></p>
                  <div className="mt-2 flex space-x-2">
                      <button 
                          onClick={() => handleNavigate(loc.coords)}
                          className="w-full bg-blue-600 text-white text-xs py-1.5 rounded-md hover:bg-blue-700 transition-colors"
                      >
                          Navigate
                      </button>
                      <button 
                          onClick={() => onMarkerClick(loc)}
                          className="w-full bg-emerald-600 text-white text-xs py-1.5 rounded-md hover:bg-emerald-700 transition-colors"
                      >
                          Book Now
                      </button>
                  </div>
              </div>
            </Popup>
          </Marker>
        );
      })}
      {userLocation && (
         <Marker position={userLocation} icon={userLocationIcon}>
            <Popup>You are here.</Popup>
         </Marker>
      )}
    </MapContainer>
  );
};

export default ParkingMap;