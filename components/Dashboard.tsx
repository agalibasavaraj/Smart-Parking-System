import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ParkingLocation, ParkingCategory, UserStats, VehicleType } from '../types';
import { PARKING_LOCATIONS, USER_STATS, BOOKING_HISTORY } from '../constants';
import ParkingMap from './Map';
import BookingModal from './BookingModal';
import { Building, ShoppingCart, Clapperboard, Landmark, Wallet, Ticket, Car, LogOut, MapPin, User, Users, Star, Sparkles, LayoutGrid, X, Layers, ImageEdit, Search, QrCode, Ban, Loader } from './Icons';


// --- QrCodeScannerModal Component Definition ---
interface QrCodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const QrCodeScannerModal: React.FC<QrCodeScannerModalProps> = ({ isOpen, onClose }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        if (isOpen) {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
                .then(stream => {
                    streamRef.current = stream;
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                })
                .catch(err => {
                    console.error("Camera Error:", err);
                    alert("Could not access the camera. Please grant permission and try again.");
                    onClose();
                });
        } else {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
        }
        return () => {
             if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [isOpen, onClose]);
    
    const handleSimulateScan = () => {
        alert("Scan successful! Discount code 'SAVE20' applied.");
        onClose();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                 <motion.div
                    className="fixed inset-0 bg-black/80 flex justify-center items-center z-50 p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                >
                    <motion.div
                        className="bg-gray-900 w-full max-w-md rounded-2xl shadow-2xl p-6 relative overflow-hidden"
                        onClick={e => e.stopPropagation()}
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                    >
                         <h2 className="text-xl font-bold text-center text-emerald-400 mb-4">Scan QR Code</h2>
                         <div className="w-full aspect-square rounded-lg bg-gray-800 overflow-hidden relative">
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover"></video>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-2/3 h-2/3 border-4 border-emerald-400/50 rounded-lg"></div>
                            </div>
                            <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-400 animate-[scan_2s_ease-in-out_infinite]"></div>
                            <style>{`@keyframes scan { 0% { transform: translateY(0); } 100% { transform: translateY(calc(100% - 4px)); } }`}</style>
                        </div>
                        <p className="text-center text-sm text-gray-400 mt-4">Point your camera at a parking spot or discount QR code.</p>
                         <button onClick={handleSimulateScan} className="w-full mt-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg transition-colors">
                            Simulate Scan
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

// --- PlotViewModal Component Definition ---
interface PlotViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  spot: ParkingLocation | null;
  onConfirm: (spotId: string) => void;
  onConfirmBulk: () => void;
  vehicleType: VehicleType | 'All';
}

const generateSpots = (totalSpotsForLevel: number, totalAvailableForLevel: number, level: number, location: ParkingLocation) => {
    const spots: { id: string; status: 'available' | 'occupied'; supportedTypes: VehicleType[] }[] = [];
    const occupiedCount = Math.max(0, totalSpotsForLevel - totalAvailableForLevel);
    const occupiedIndices = new Set<number>();
    
    if (totalSpotsForLevel > 0) {
        while(occupiedIndices.size < occupiedCount) {
            occupiedIndices.add(Math.floor(Math.random() * totalSpotsForLevel));
        }
    }

    for (let i = 0; i < totalSpotsForLevel; i++) {
        const row = String.fromCharCode(65 + Math.floor(i / 10));
        const number = (i % 10) + 1;
        
        let supportedTypes: VehicleType[];
        const randomFactor = Math.random();
        if(location.supportedVehicleTypes.includes(VehicleType.Motorcycle) && randomFactor < 0.1) {
            supportedTypes = [VehicleType.Motorcycle]; // 10% are motorcycle only
        } else if (location.supportedVehicleTypes.includes(VehicleType.SUV) && randomFactor > 0.8) {
            supportedTypes = [VehicleType.Hatchback, VehicleType.Sedan, VehicleType.SUV]; // 20% are larger spots
        } else {
            supportedTypes = [VehicleType.Hatchback, VehicleType.Sedan]; // Default standard spots
        }

        spots.push({
            id: `L${level}-${row}${number}`,
            status: occupiedIndices.has(i) ? 'occupied' : 'available',
            supportedTypes,
        });
    }
    return spots;
};


const PlotViewModal: React.FC<PlotViewModalProps> = ({ isOpen, onClose, spot, onConfirm, onConfirmBulk, vehicleType }) => {
    const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
    const [currentLevel, setCurrentLevel] = useState(1);

    const { levels, spotsPerLevel } = useMemo(() => {
        if (!spot) return { levels: [], spotsPerLevel: 0 };
        const total = Math.min(spot.totalSlots, 150); // Cap at 150 for display
        const calculatedSpotsPerLevel = 50;
        const numLevels = Math.max(1, Math.ceil(total / calculatedSpotsPerLevel));
        const levelArray = Array.from({ length: numLevels }, (_, i) => i + 1);
        return { levels: levelArray, spotsPerLevel: calculatedSpotsPerLevel };
    }, [spot]);

    const parkingSpots = useMemo(() => {
        if (!spot || levels.length === 0) return [];
        
        const availabilityRatio = spot.totalSlots > 0 ? spot.availableSlots / spot.totalSlots : 0;
        const totalAvailableForLevel = Math.round(availabilityRatio * spotsPerLevel);
        const randomizedAvailable = Math.max(0, totalAvailableForLevel - Math.floor(Math.random() * 5));

        const generated = generateSpots(spotsPerLevel, randomizedAvailable, currentLevel, spot);
        return generated.map(s => {
            const isSuitable = vehicleType === 'All'
                || vehicleType === VehicleType.Any
                || s.supportedTypes.includes(VehicleType.Any)
                || s.supportedTypes.includes(vehicleType as VehicleType);
            return { ...s, isSuitable };
        });
    }, [spot, currentLevel, levels, spotsPerLevel, vehicleType]);

    const availableSpotsCount = useMemo(() => {
        return parkingSpots.filter(s => s.status === 'available' && s.isSuitable).length;
    }, [parkingSpots]);

    useEffect(() => {
        if (!isOpen) {
          setTimeout(() => {
            setSelectedSpotId(null);
            setCurrentLevel(1);
          }, 300);
        }
    }, [isOpen]);
    
    useEffect(() => {
        setSelectedSpotId(null);
    }, [currentLevel, vehicleType]);

    const handleSpotClick = (spotId: string, status: 'available' | 'occupied', isSuitable: boolean) => {
        if (status === 'occupied' || !isSuitable) return;
        setSelectedSpotId(currentId => currentId === spotId ? null : spotId);
    };

    const handleConfirm = () => {
        if(selectedSpotId) {
            onConfirm(selectedSpotId);
        }
    };
    
    const backdropVariants: Variants = {
        visible: { opacity: 1 },
        hidden: { opacity: 0 },
    };

    const modalVariants: Variants = {
        hidden: { scale: 0.9, opacity: 0 },
        visible: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 400, damping: 30 } },
        exit: { scale: 0.9, opacity: 0, transition: { duration: 0.2 } }
    };

    if (!spot) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                  className="fixed inset-0 bg-black/70 flex justify-center items-center z-50 p-4"
                  onClick={onClose}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  variants={backdropVariants}
                >
                    <motion.div
                        className="bg-gray-900 text-white w-full max-w-2xl rounded-2xl shadow-2xl p-6 relative"
                        onClick={e => e.stopPropagation()}
                        variants={modalVariants}
                    >
                        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors" aria-label="Close">
                            <X className="w-6 h-6"/>
                        </button>
                        
                        <div className="flex items-center gap-3 mb-4">
                          <Layers className="w-8 h-8 text-emerald-400" />
                          <div>
                            <h2 className="text-xl font-bold text-emerald-400">Select Your Spot</h2>
                            <p className="text-sm text-gray-400">{spot.name} - <span className="font-semibold">Showing spots for: {vehicleType}</span></p>
                          </div>
                        </div>
                        
                        {levels.length > 1 && (
                            <div className="flex justify-center mb-4 border-b border-gray-700">
                                {levels.map(level => (
                                    <button
                                        key={level}
                                        onClick={() => setCurrentLevel(level)}
                                        className={`px-4 py-2 text-sm font-medium transition-colors ${currentLevel === level ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-gray-400 hover:text-white'}`}
                                    >
                                        Level {level}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 my-6">
                            {parkingSpots.map(({id, status, isSuitable}) => {
                                const isSelected = selectedSpotId === id;
                                return (
                                    <motion.button 
                                      key={id}
                                      onClick={() => handleSpotClick(id, status, isSuitable)}
                                      disabled={status === 'occupied' || !isSuitable}
                                      className={`
                                        h-10 rounded-md text-xs font-bold transition-colors flex items-center justify-center
                                        ${status === 'occupied' ? 'bg-red-900/40 text-red-400/50 cursor-not-allowed opacity-70' : ''}
                                        ${!isSuitable && status !== 'occupied' ? 'bg-gray-700/40 text-gray-500/50 cursor-not-allowed opacity-70' : ''}
                                        ${status === 'available' && isSuitable ? 'bg-emerald-800/60 hover:bg-emerald-700/80 text-emerald-300' : ''}
                                        ${isSelected ? '!bg-amber-500 text-gray-900 ring-2 ring-white' : ''}
                                      `}
                                      whileHover={(status === 'available' && isSuitable) ? { scale: 1.1, zIndex: 1 } : {}}
                                      whileTap={(status === 'available' && isSuitable) ? { scale: 0.95 } : {}}
                                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                                    >
                                      {status === 'occupied' ? <Car className="w-5 h-5" /> : !isSuitable ? <Ban className="w-5 h-5"/> : id.split('-')[1]}
                                    </motion.button>
                                );
                            })}
                        </div>

                        <div className="flex items-center justify-center gap-4 text-xs sm:text-sm text-gray-300 mb-6 flex-wrap">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-md bg-emerald-800/60 border border-emerald-600"/>
                                <span>Available</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-md bg-amber-500 border border-amber-300"/>
                                <span>Selected</span>
                            </div>
                             <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-md bg-gray-700/40 border border-gray-600 flex items-center justify-center"><Ban className="w-3 h-3 text-gray-500/80"/></div>
                                <span>Not Suitable</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded-md bg-red-900/40 border border-red-700 flex items-center justify-center"><Car className="w-3 h-3 text-red-400/80"/></div>
                                <span>Occupied</span>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col sm:flex-row-reverse gap-3">
                            <button 
                                onClick={handleConfirm}
                                disabled={!selectedSpotId}
                                className="w-full flex-1 bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg transition-colors
                                disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
                                hover:bg-emerald-700"
                            >
                                {selectedSpotId ? `Proceed to Book Spot ${selectedSpotId}` : 'Select an Available Spot'}
                            </button>
                             <button 
                                onClick={onConfirmBulk}
                                disabled={availableSpotsCount === 0}
                                className="w-full flex-1 bg-sky-600 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2
                                disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
                                hover:bg-sky-700"
                            >
                                <Users className="w-5 h-5"/>
                                Book All Suitable ({availableSpotsCount})
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

// --- Main Dashboard Component ---
interface DashboardProps {
  onLogout: () => void;
  onNavigateToProfile: () => void;
  onNavigateToEditor: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onLogout, onNavigateToProfile, onNavigateToEditor }) => {
  const [activeCategory, setActiveCategory] = useState<ParkingCategory | 'All' | 'Favorites'>('All');
  const [sortBy, setSortBy] = useState<string>('distance');
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleType | 'All'>('All');
  const [mapCenter, setMapCenter] = useState<[number, number]>([12.9716, 77.5946]); // Default to Bengaluru
  const [mapZoom, setMapZoom] = useState(12);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationMessage, setLocationMessage] = useState('');
  
  const [selectedSpot, setSelectedSpot] = useState<ParkingLocation | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isPlotModalOpen, setIsPlotModalOpen] = useState(false);
  const [confirmedSpotId, setConfirmedSpotId] = useState<string | null>(null);
  const [isFastTrackBooking, setIsFastTrackBooking] = useState(false);
  const locationRefs = useRef(new Map());
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Initialize favorites with error handling for corrupted localStorage data
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
        const savedFavorites = localStorage.getItem('favoriteParkingSpots');
        return savedFavorites ? JSON.parse(savedFavorites) : [];
    } catch (e) {
        console.warn("Failed to parse favoriteParkingSpots from localStorage:", e);
        return [];
    }
  });

  const toggleFavorite = useCallback((spotId: number) => {
    setFavorites(prevFavorites => {
        const newFavorites = prevFavorites.includes(spotId)
            ? prevFavorites.filter(id => id !== spotId)
            : [...prevFavorites, spotId];
        localStorage.setItem('favoriteParkingSpots', JSON.stringify(newFavorites));
        return newFavorites;
    });
  }, []);
  
  const recommendedSpots = useMemo(() => {
     const now = new Date();
    const currentHour = now.getHours();
    const currentDay = now.getDay();

    const isWeekend = currentDay === 0 || currentDay === 6;
    const isEvening = currentHour >= 18;
    const isWorkHours = currentHour >= 9 && currentHour < 18 && !isWeekend;

    const categoryCounts = BOOKING_HISTORY.reduce((acc, booking) => {
      acc[booking.category] = (acc[booking.category] || 0) + 1;
      return acc;
    }, {} as { [key in ParkingCategory]?: number });

    const favoriteCategory = Object.keys(categoryCounts).length > 0
        ? (Object.keys(categoryCounts) as ParkingCategory[]).reduce((a, b) => categoryCounts[a]! > categoryCounts[b]! ? a : b)
        : null;

    const getRecommendationReason = (spot: ParkingLocation): string => {
        if (favorites.includes(spot.id)) return "❤️ Your Favorite";
        if (spot.distance < 3) return "📍 Close to you";
        if (spot.category === favoriteCategory) return `✨ Based on your history`;
        if (isWeekend || isEvening) {
            if (spot.category === ParkingCategory.Mall || spot.category === ParkingCategory.Theater) return "🎉 Popular this time";
        }
        if (isWorkHours && spot.category === ParkingCategory.Office) {
            return "🏢 Good for work hours";
        }
        return "🔥 Top Pick";
    };

    const scoredLocations = PARKING_LOCATIONS.map(spot => {
        let score = 0;
        score += (15 - spot.distance) * 5; 
        if (spot.category === favoriteCategory) score += 50;
        if (favorites.includes(spot.id)) score += 100;

        if (isWorkHours && spot.category === ParkingCategory.Office) score += 30;
        if ((isWeekend || isEvening) && (spot.category === ParkingCategory.Mall || spot.category === ParkingCategory.Theater)) score += 30;
        const availabilityRatio = spot.availableSlots / spot.totalSlots;
        if (availabilityRatio > 0.1) score += availabilityRatio * 20;
        else score -= 50; 
        return { ...spot, score, reason: getRecommendationReason(spot) };
    });

    return scoredLocations.sort((a, b) => b.score - a.score).slice(0, 4);
  }, [favorites]);

  const sortedAndFilteredLocations = useMemo(() => {
    let locations: ParkingLocation[];

    if (activeCategory === 'Favorites') {
      locations = PARKING_LOCATIONS.filter(loc => favorites.includes(loc.id));
    } else if (activeCategory === 'All') {
      locations = PARKING_LOCATIONS;
    } else {
      locations = PARKING_LOCATIONS.filter(loc => loc.category === activeCategory);
    }
    
    let filteredLocations = locations;

    if (selectedVehicleType !== 'All') {
        filteredLocations = locations.filter(loc => 
            loc.supportedVehicleTypes.includes(VehicleType.Any) ||
            loc.supportedVehicleTypes.includes(selectedVehicleType as VehicleType)
        );
    }
    
    if (searchQuery.trim() !== '') {
      const lowercasedQuery = searchQuery.toLowerCase();
      filteredLocations = filteredLocations.filter(loc =>
        loc.name.toLowerCase().includes(lowercasedQuery) ||
        loc.address.toLowerCase().includes(lowercasedQuery)
      );
    }

    const sortableLocations = [...filteredLocations];

    switch (sortBy) {
        case 'price': sortableLocations.sort((a, b) => a.pricePerHour - b.pricePerHour); break;
        case 'availability': sortableLocations.sort((a, b) => b.availableSlots - a.availableSlots); break;
        case 'distance': default: sortableLocations.sort((a, b) => a.distance - b.distance); break;
    }
    
    return sortableLocations;
  }, [activeCategory, favorites, sortBy, selectedVehicleType, searchQuery]);
  
  const handleViewOnMap = useCallback((spot: ParkingLocation) => {
    setMapCenter(spot.coords);
    setMapZoom(15);
    const node = locationRefs.current.get(spot.id);
    if (node) {
        node.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
        });
    }
  }, []);

  const handleOpenPlotView = useCallback((spot: ParkingLocation) => {
    setSelectedSpot(spot);
    setIsPlotModalOpen(true);
  }, []);

  const handlePlotConfirmation = useCallback((spotId: string) => {
    setConfirmedSpotId(spotId);
    setIsPlotModalOpen(false);
    setIsFastTrackBooking(true);
    setIsBookingModalOpen(true);
  }, []);
  
  const handleBulkPlotConfirmation = useCallback(() => {
    setConfirmedSpotId('ALL_AVAILABLE');
    setIsPlotModalOpen(false);
    setIsBookingModalOpen(true);
  }, []);

  const handleGetCurrentLocation = useCallback(() => {
    if (navigator.geolocation) {
      setLocationMessage('Fetching your location...');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const newLocation: [number, number] = [latitude, longitude];
          setUserLocation(newLocation);
          setMapCenter(newLocation);
          setMapZoom(16);
          setLocationMessage('You are here ✅');
          setTimeout(() => setLocationMessage(''), 3000);
        },
        (err) => {
          console.error("Geolocation error:", err);
          alert("Unable to fetch location. Please allow permission and try again.");
          setLocationMessage('');
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  }, []);

  const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) => (
    <div className="bg-gray-800/50 p-4 rounded-lg flex items-center space-x-4">
      <div className="bg-emerald-500/20 p-3 rounded-full">{icon}</div>
      <div>
        <p className="text-sm text-gray-400">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </div>
  );
  
  const categoryIcons: { [key in ParkingCategory]: React.ReactNode } = {
    [ParkingCategory.Mall]: <ShoppingCart className="w-5 h-5" />,
    [ParkingCategory.Office]: <Building className="w-5 h-5" />,
    [ParkingCategory.Theater]: <Clapperboard className="w-5 h-5" />,
    [ParkingCategory.Public]: <Landmark className="w-5 h-5" />,
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="flex flex-col lg:flex-row h-screen p-4 gap-4"
      >
        <aside className="w-full lg:w-1/3 xl:w-1/4 flex flex-col gap-4">
          <header className="bg-gray-800/50 p-4 rounded-lg flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Car className="w-8 h-8 text-emerald-400"/>
                <h1 className="text-xl font-bold">Smart Parking</h1>
              </div>
              <div className="flex items-center gap-1">
                 <button onClick={() => setIsScannerOpen(true)} className="p-2 rounded-full hover:bg-gray-700 transition-colors" aria-label="Scan QR Code">
                    <QrCode className="w-5 h-5 text-gray-400"/>
                </button>
                <button onClick={onNavigateToEditor} className="p-2 rounded-full hover:bg-gray-700 transition-colors" aria-label="Open AI Image Editor">
                    <ImageEdit className="w-5 h-5 text-gray-400"/>
                </button>
                <button onClick={onNavigateToProfile} className="p-2 rounded-full hover:bg-gray-700 transition-colors" aria-label="Open Profile">
                    <User className="w-5 h-5 text-gray-400"/>
                </button>
                <button onClick={onLogout} className="p-2 rounded-full hover:bg-gray-700 transition-colors" aria-label="Logout">
                    <LogOut className="w-5 h-5 text-gray-400"/>
                </button>
              </div>
          </header>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
              <StatCard icon={<Ticket className="text-emerald-400"/>} label="Total Bookings" value={USER_STATS.totalBookings} />
              <StatCard icon={<Car className="text-emerald-400"/>} label="Active Bookings" value={USER_STATS.activeBookings} />
              <StatCard icon={<Wallet className="text-emerald-400"/>} label="Total Spent" value={`₹${USER_STATS.totalSpent.toLocaleString('en-IN')}`} />
          </div>

          <div className="bg-gray-800/50 p-4 rounded-lg">
            <h2 className="font-bold mb-3">Find Parking</h2>
            <div className="space-y-3">
              <input type="text" placeholder="From: Your Location" className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
              <input type="text" placeholder="To: Destination" className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
              <button onClick={handleGetCurrentLocation} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm py-2 rounded-md shadow transition-colors flex items-center justify-center gap-2">
                <MapPin className="w-4 h-4"/> Use My Current Location
              </button>
              {locationMessage && <p className="text-center text-xs text-emerald-400 mt-2">{locationMessage}</p>}
            </div>
          </div>

          <div className="bg-gray-800/50 p-4 rounded-lg flex-grow overflow-y-auto">
            <h2 className="font-bold mb-3">Booking History</h2>
            <ul className="space-y-3">
              {BOOKING_HISTORY.map(booking => (
                <li key={booking.id} className="text-sm bg-gray-700/50 p-3 rounded-md">
                  <div className="flex justify-between font-semibold">
                    <span>{booking.locationName}</span>
                    <span className="text-emerald-400">₹{booking.totalAmount}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>{booking.duration} hours</span>
                    <span>{booking.date}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <main className="w-full lg:w-2/3 xl:w-3/4 flex flex-col gap-4">
          <div className="h-1/2 lg:h-2/5 relative rounded-lg overflow-hidden shadow-lg">
             <ParkingMap 
                center={mapCenter} 
                zoom={mapZoom} 
                locations={sortedAndFilteredLocations}
                onMarkerClick={handleOpenPlotView}
                userLocation={userLocation}
              />
          </div>

          <div className="h-1/2 lg:h-3/5 flex flex-col bg-gray-800/50 p-4 rounded-lg">
            <div className="mb-4">
                <h2 className="text-lg font-bold text-gray-200 flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Recommended For You
                </h2>
                <div className="flex space-x-4 overflow-x-auto pb-3 -mx-2 px-2">
                    {recommendedSpots.map((spot, index) => (
                        <motion.div
                            key={spot.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: index * 0.1 } }}
                            className="flex-shrink-0 w-64 bg-gray-700/50 rounded-lg p-3 shadow-md hover:ring-1 hover:ring-amber-500/50 transition-all cursor-pointer"
                            onClick={() => handleOpenPlotView(spot)}
                        >
                            <div className="flex justify-between items-start">
                                <h3 className="font-bold text-sm text-white pr-2">{spot.name}</h3>
                                <p className="text-xs font-medium bg-amber-500/20 text-amber-300 px-2 py-1 rounded-full whitespace-nowrap">{spot.reason}</p>
                            </div>
                            <div className="flex justify-between items-center mt-3 text-xs">
                                <p><span className="font-bold text-emerald-400">₹{spot.pricePerHour}</span><span className="text-gray-400">/hr</span></p>
                                <p><span className="font-bold text-amber-400">{spot.availableSlots}</span> <span className="text-gray-400">slots</span></p>
                                <p><span className="font-bold text-blue-400">{spot.distance.toFixed(1)}</span> <span className="text-gray-400">km</span></p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>

            <div className="flex-shrink-0 border-t border-gray-700 pt-4">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                  <div className="flex-grow flex space-x-2 border-b border-gray-700 overflow-x-auto pb-2">
                      {['All', 'Favorites', ...Object.values(ParkingCategory)].map(cat => (
                      <button 
                          key={cat}
                          onClick={() => setActiveCategory(cat as ParkingCategory | 'All' | 'Favorites')}
                          className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${activeCategory === cat ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-gray-400 hover:text-white'}`}
                      >
                          {cat}
                      </button>
                      ))}
                  </div>
                   <div className="relative mt-2 sm:mt-0 sm:pb-2 sm:ml-4 flex-shrink-0">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"/>
                        <input
                            type="text"
                            placeholder="Search locations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-gray-900 border border-gray-600 rounded-full py-1.5 pl-9 pr-3 text-sm w-full sm:w-48 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                    </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-3 gap-2">
                 <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-400 whitespace-nowrap flex items-center gap-2">
                        <Car className="w-5 h-5"/> Vehicle Type:
                    </span>
                    <div className="flex space-x-2 overflow-x-auto pb-1">
                        {['All', ...Object.values(VehicleType)].filter(v => v !== VehicleType.Any).map(type => (
                            <button
                                key={type}
                                onClick={() => setSelectedVehicleType(type as VehicleType | 'All')}
                                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap ${
                                    selectedVehicleType === type
                                        ? 'bg-emerald-500 text-white shadow-md'
                                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                </div>
                  <div className="flex items-center flex-shrink-0">
                      <label htmlFor="sort-by" className="text-sm text-gray-400 mr-2 whitespace-nowrap">Sort by:</label>
                      <select 
                          id="sort-by" 
                          value={sortBy} 
                          onChange={e => setSortBy(e.target.value)} 
                          className="bg-gray-700 text-white text-sm rounded-md px-2 py-1 border border-gray-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      >
                          <option value="distance">Distance</option>
                          <option value="price">Price</option>
                          <option value="availability">Availability</option>
                      </select>
                  </div>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto pr-2 mt-4">
              <AnimatePresence>
                <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {sortedAndFilteredLocations.map((spot, index) => (
                    <motion.div
                      ref={(node) => {
                          if (node) {
                              locationRefs.current.set(spot.id, node);
                          } else {
                              locationRefs.current.delete(spot.id);
                          }
                      }}
                      layout
                      key={spot.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="bg-gray-700/50 p-4 rounded-lg flex flex-col justify-between shadow-md hover:shadow-emerald-500/10 hover:ring-1 hover:ring-emerald-500/50 transition-all"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold text-lg">{spot.name}</h3>
                          <div className="flex items-center gap-2">
                            <motion.button
                                whileTap={{ scale: 1.2 }}
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(spot.id); }}
                                className="p-2 -m-2 text-gray-500 hover:text-amber-400 transition-colors"
                                aria-label={favorites.includes(spot.id) ? 'Remove from favorites' : 'Add to favorites'}
                            >
                                <Star className={`w-5 h-5 ${favorites.includes(spot.id) ? 'fill-current text-amber-400' : ''}`} />
                            </motion.button>
                            <div className="text-emerald-400 p-2 bg-gray-800 rounded-full">{categoryIcons[spot.category]}</div>
                          </div>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">{spot.address}</p>
                        <div className="flex justify-between items-center mt-4 text-sm">
                          <p><span className="font-bold text-emerald-400">₹{spot.pricePerHour}</span> / hour</p>
                          <p><span className="font-bold text-amber-400">{spot.availableSlots}</span> slots left</p>
                        </div>
                      </div>
                      <div className="flex space-x-2 mt-4">
                        <button onClick={() => handleViewOnMap(spot)} className="w-full bg-gray-600 hover:bg-gray-500 text-white text-xs py-2 rounded-md transition-colors">View on Map</button>
                        <button onClick={() => handleOpenPlotView(spot)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2 rounded-md transition-colors">Book Now</button>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
               {sortedAndFilteredLocations.length === 0 && (
                    <div className="text-center py-10">
                         {searchQuery ? <Search className="w-12 h-12 mx-auto text-gray-600"/> : 
                          activeCategory === 'Favorites' ? <Star className="w-12 h-12 mx-auto text-gray-600"/> :
                          <Car className="w-12 h-12 mx-auto text-gray-600"/>}
                        <h3 className="mt-2 text-sm font-medium text-gray-400">
                             {activeCategory === 'Favorites' ? 'No Favorites Yet' : 'No Parking Found'}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                             {searchQuery ? `Your search for "${searchQuery}" did not match any locations.` : 
                              activeCategory === 'Favorites' ? "Tap the star icon on any parking spot to add it to your favorites." :
                              "Try selecting a different category or vehicle type."}
                        </p>
                    </div>
                )}
            </div>
          </div>
        </main>
      </motion.div>
      <PlotViewModal
        isOpen={isPlotModalOpen}
        onClose={() => setIsPlotModalOpen(false)}
        spot={selectedSpot}
        onConfirm={handlePlotConfirmation}
        onConfirmBulk={handleBulkPlotConfirmation}
        vehicleType={selectedVehicleType}
      />
      <BookingModal 
        isOpen={isBookingModalOpen} 
        onClose={() => {
          setIsBookingModalOpen(false);
          setIsFastTrackBooking(false);
        }} 
        spot={selectedSpot}
        spotId={confirmedSpotId}
        fastTrack={isFastTrackBooking}
      />
      <QrCodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
      />
    </>
  );
};

export default Dashboard;