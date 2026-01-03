import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle, Bell, Camera, Star, Car, Bike, Trash2, PlusCircle, MapPin } from './Icons';
import { PAYMENT_HISTORY, BOOKING_HISTORY, PARKING_LOCATIONS } from '../constants';

interface UserProfileProps {
  onNavigateToDashboard: () => void;
}

const ToggleSwitch: React.FC<{ enabled: boolean; onChange: () => void }> = ({ enabled, onChange }) => {
  return (
    <div
      onClick={onChange}
      className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
        enabled ? 'bg-emerald-500 justify-end' : 'bg-gray-600 justify-start'
      }`}
    >
      <motion.div
        layout
        className="w-4 h-4 bg-white rounded-full shadow-md"
        transition={{ type: 'spring', stiffness: 700, damping: 30 }}
      />
    </div>
  );
};

interface Vehicle {
  id: number;
  number: string;
  type: 'Car' | 'Bike';
  isDefault: boolean;
}


const UserProfile: React.FC<UserProfileProps> = ({ onNavigateToDashboard }) => {
  const [editing, setEditing] = useState(false);
  const [user, setUser] = useState({
    name: "Basavaraj A",
    email: "basavaraj@example.com",
    phone: "+91 9876543210",
    membership: "Premium",
    membershipExpiry: "December 2024",
    benefits: ["24/7 Priority Support", "5% Off All Bookings", "Free Valet on Weekends"],
  });
  
  const [vehicles, setVehicles] = useState<Vehicle[]>([
    { id: 1, number: 'KA-05-MH-1122', type: 'Car', isDefault: true },
    { id: 2, number: 'KA-01-AB-1234', type: 'Bike', isDefault: false },
  ]);
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({ number: '', type: 'Car' as 'Car' | 'Bike' });


  const [formData, setFormData] = useState(user);
  const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notificationSettings, setNotificationSettings] = useState({
    confirmations: true,
    reminders: true,
    promotions: false,
  });

  // Lazy initialization with error handling for localStorage
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
        const saved = localStorage.getItem('favoriteParkingSpots');
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.warn("Failed to parse favoriteParkingSpots from localStorage:", e);
        return [];
    }
  });

  const handleRemoveFavorite = (id: number) => {
    const newFavs = favorites.filter(f => f !== id);
    setFavorites(newFavs);
    localStorage.setItem('favoriteParkingSpots', JSON.stringify(newFavs));
  };
  
  const favoriteSpots = PARKING_LOCATIONS.filter(p => favorites.includes(p.id));

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('notificationSettings');
    if (savedSettings) {
      setNotificationSettings(JSON.parse(savedSettings));
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('notificationSettings', JSON.stringify(notificationSettings));
  }, [notificationSettings]);


  useEffect(() => {
    // This will update the button state if permissions change while the component is mounted
    const interval = setInterval(() => {
        if (Notification.permission !== notificationPermission) {
            setNotificationPermission(Notification.permission);
        }
    }, 1000);
    return () => clearInterval(interval);
  }, [notificationPermission]);

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined' || !('requestPermission' in Notification)) {
        alert('This browser does not support desktop notifications.');
        return;
    }

    if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission === 'granted') {
            new Notification('Notifications Enabled!', {
                body: 'You will now receive booking confirmations and reminders.',
            });
        }
    } else if (Notification.permission === 'denied') {
        alert('Notifications are blocked. Please enable them in your browser settings to receive updates.');
    }
  };

  const handleSettingToggle = (setting: keyof typeof notificationSettings) => {
    setNotificationSettings(prev => ({
        ...prev,
        [setting]: !prev[setting],
    }));
  };

  const handleAddNewVehicle = () => {
    if (newVehicle.number.trim() === '') return;
    setVehicles([...vehicles, { ...newVehicle, id: Date.now(), isDefault: vehicles.length === 0 }]);
    setNewVehicle({ number: '', type: 'Car' });
    setIsAddingVehicle(false);
  };

  const handleRemoveVehicle = (id: number) => {
    setVehicles(vehicles.filter(v => v.id !== id));
  };

  const handleSetDefault = (id: number) => {
    setVehicles(vehicles.map(v => ({ ...v, isDefault: v.id === id })));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSave = () => {
    setUser(formData);
    setEditing(false);
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePic(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };


  return (
    <motion.div 
      className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
        <div className="flex items-center gap-4">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onNavigateToDashboard}
            className="p-2 bg-gray-800/50 rounded-full text-gray-400 hover:text-white transition-colors"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="w-6 h-6" />
          </motion.button>
          
          <div className="relative group">
            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-500 to-green-400 flex items-center justify-center text-white text-2xl font-semibold shadow-lg overflow-hidden">
                {profilePic ? (
                    <img src={profilePic} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                    <span>{user.name.charAt(0)}</span>
                )}
            </div>
            <div 
                onClick={handleUploadClick}
                className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Upload profile picture"
            >
                <Camera className="w-6 h-6 text-white" />
            </div>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />

          <div>
            <h1 className="text-3xl font-bold text-emerald-400">{user.name}</h1>
            <p className="text-sm text-gray-400">{user.email}</p>
          </div>
        </div>
        <motion.button
          onClick={() => setEditing(!editing)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-2 bg-emerald-600 text-white rounded-lg shadow-md hover:bg-emerald-700 transition-colors"
        >
          {editing ? "Cancel" : "Edit Profile"}
        </motion.button>
      </div>

      <div className="grid md:grid-cols-2 gap-8 mb-10">
        {/* Profile Info Card */}
        <motion.div
          layout
          className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-8"
        >
          <h2 className="text-lg font-semibold text-gray-300 mb-6 border-b border-gray-700 pb-3">Profile Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {Object.keys(user).filter(k => !['membership', 'membershipExpiry', 'benefits'].includes(k)).map((key) => (
              <div key={key}>
                <label className="block text-sm text-gray-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</label>
                {editing ? (
                  <input
                    type="text"
                    name={key}
                    value={formData[key as keyof Omit<typeof user, 'membership' | 'membershipExpiry' | 'benefits'>]}
                    onChange={handleChange}
                    className="mt-1 w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                ) : (
                  <p className="mt-1 text-white font-medium">{user[key as keyof Omit<typeof user, 'membership' | 'membershipExpiry' | 'benefits'>]}</p>
                )}
              </div>
            ))}
          </div>

          {editing && (
            <div className="mt-8 text-right">
              <motion.button
                onClick={handleSave}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg shadow-md transition-colors"
              >
                Save Changes
              </motion.button>
            </div>
          )}
        </motion.div>

        {/* My Vehicles Card */}
        <motion.div layout className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-8">
            <h2 className="text-lg font-semibold text-gray-300 mb-6 border-b border-gray-700 pb-3">My Vehicles</h2>
            <div className="space-y-3">
              <AnimatePresence>
                {vehicles.map(vehicle => (
                  <motion.div 
                    key={vehicle.id} 
                    layout
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="flex items-center justify-between bg-gray-700/50 p-3 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {vehicle.type === 'Car' ? <Car className="w-6 h-6 text-sky-400" /> : <Bike className="w-6 h-6 text-fuchsia-400" />}
                      <div>
                        <p className="font-mono font-semibold text-white">{vehicle.number}</p>
                        <p className="text-xs text-gray-400">{vehicle.type}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {vehicle.isDefault ? (
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-500/20 px-2 py-1 rounded-full">Default</span>
                      ) : (
                        <button onClick={() => handleSetDefault(vehicle.id)} className="text-xs text-gray-400 hover:text-white transition">Set Default</button>
                      )}
                      <button onClick={() => handleRemoveVehicle(vehicle.id)} className="p-1 text-gray-500 hover:text-red-500 transition"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <AnimatePresence>
                {isAddingVehicle && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-gray-700/50 p-3 rounded-lg overflow-hidden"
                  >
                    <div className="flex gap-2">
                        <input type="text" value={newVehicle.number} onChange={e => setNewVehicle({...newVehicle, number: e.target.value.toUpperCase()})} placeholder="KA-01-XX-1234" className="flex-grow bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                        <select value={newVehicle.type} onChange={e => setNewVehicle({...newVehicle, type: e.target.value as 'Car' | 'Bike'})} className="bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500">
                          <option>Car</option>
                          <option>Bike</option>
                        </select>
                    </div>
                    <div className="flex gap-2 mt-2">
                        <button onClick={() => setIsAddingVehicle(false)} className="w-full bg-gray-600 text-white text-sm py-2 rounded-md hover:bg-gray-500 transition">Cancel</button>
                        <button onClick={handleAddNewVehicle} className="w-full bg-emerald-600 text-white text-sm py-2 rounded-md hover:bg-emerald-700 transition">Add</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {!isAddingVehicle && (
              <button onClick={() => setIsAddingVehicle(true)} className="w-full mt-4 border-2 border-dashed border-gray-600 text-gray-400 rounded-lg py-2 hover:bg-gray-700/50 hover:border-emerald-500 hover:text-emerald-400 transition flex items-center justify-center gap-2">
                <PlusCircle className="w-5 h-5"/> Add New Vehicle
              </button>
            )}
        </motion.div>
      </div>

      {/* Favorite Locations */}
        <motion.div layout className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-8 mb-10">
            <h2 className="text-lg font-semibold text-gray-300 mb-6 border-b border-gray-700 pb-3 flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-current" /> Favorite Locations
            </h2>
            {favoriteSpots.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <AnimatePresence>
                        {favoriteSpots.map(spot => (
                            <motion.div 
                                key={spot.id}
                                layout
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="bg-gray-700/50 p-4 rounded-lg flex justify-between items-start group"
                            >
                                <div>
                                    <h3 className="font-bold text-white">{spot.name}</h3>
                                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                        <MapPin className="w-3 h-3"/> {spot.address}
                                    </p>
                                    <div className="flex gap-3 mt-2 text-xs">
                                        <span className="text-emerald-400">₹{spot.pricePerHour}/hr</span>
                                        <span className="text-gray-400">{spot.category}</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => handleRemoveFavorite(spot.id)}
                                    className="text-amber-400 hover:text-red-400 transition-colors p-2 bg-gray-800 rounded-full opacity-100 sm:opacity-0 group-hover:opacity-100 focus:opacity-100"
                                    title="Remove from favorites"
                                >
                                    <Trash2 className="w-4 h-4"/>
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            ) : (
                 <div className="text-center py-6 text-gray-400 text-sm">
                    <Star className="w-8 h-8 text-gray-600 mx-auto mb-2"/>
                    <p>No favorite locations yet. Tap the star icon on any parking spot in the dashboard to add it here.</p>
                </div>
            )}
        </motion.div>

      {/* Settings Card */}
      <motion.div
        layout
        className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl p-8 mb-10"
      >
        <h2 className="text-lg font-semibold text-gray-300 mb-6 border-b border-gray-700 pb-3">Settings</h2>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Bell className="w-6 h-6 text-gray-400" />
            <div>
              <h3 className="text-white font-medium">Push Notifications</h3>
              <p className="text-sm text-gray-500">
                {notificationPermission === 'granted'
                    ? 'Manage your notification preferences.'
                    : 'Receive alerts for bookings and reminders.'
                }
              </p>
            </div>
          </div>
          {notificationPermission === 'granted' && (
            <div className="text-right">
              <p className="text-sm font-medium text-emerald-400">Enabled</p>
              <p className="text-xs text-gray-500">Manage in browser settings</p>
            </div>
          )}
          {notificationPermission === 'denied' && (
            <div className="text-right">
              <p className="text-sm font-medium text-red-400">Blocked</p>
              <p className="text-xs text-gray-500">Enable in browser settings</p>
            </div>
          )}
          {notificationPermission === 'default' && (
            <motion.button
              onClick={handleEnableNotifications}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg shadow-md hover:bg-sky-700 transition-colors"
            >
              Enable
            </motion.button>
          )}
        </div>
        
        {notificationPermission === 'granted' && (
           <div className="mt-6 space-y-4 border-t border-gray-700 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-gray-200">Booking Confirmations</h4>
                  <p className="text-xs text-gray-500">Get an alert when your booking is successful.</p>
                </div>
                <ToggleSwitch enabled={notificationSettings.confirmations} onChange={() => handleSettingToggle('confirmations')} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-gray-200">Booking Reminders</h4>
                  <p className="text-xs text-gray-500">Reminders before your parking session starts.</p>
                </div>
                <ToggleSwitch enabled={notificationSettings.reminders} onChange={() => handleSettingToggle('reminders')} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-gray-200">Promotional Offers</h4>
                  <p className="text-xs text-gray-500">Receive special discounts and offers.</p>
                </div>
                <ToggleSwitch enabled={notificationSettings.promotions} onChange={() => handleSettingToggle('promotions')} />
              </div>
           </div>
        )}

      </motion.div>

      {/* Additional Panels */}
      <div className="grid md:grid-cols-2 gap-8 mb-10">
        {/* Booking History */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-gradient-to-br from-emerald-600/50 to-emerald-800/50 p-6 rounded-2xl text-white shadow-lg"
        >
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span role="img" aria-label="calendar">📅</span> Recent Bookings
          </h2>
          <ul className="divide-y divide-emerald-400/20">
            {BOOKING_HISTORY.map((booking) => (
              <li key={booking.id} className="py-3 flex justify-between items-center text-sm">
                <div>
                  <p className="font-semibold">{booking.locationName}</p>
                  <p className="text-xs text-emerald-200">{booking.date}</p>
                </div>
                <span className="font-bold text-lg">₹{booking.totalAmount}</span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Membership & Rewards */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg flex flex-col"
        >
          <h2 className="text-lg font-semibold mb-4 text-gray-300 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400" /> Membership & Rewards
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-gray-700 pb-2">
              <span className="text-gray-400">Membership Level</span>
              <span className="font-semibold text-emerald-400">{user.membership}</span>
            </div>
             <div className="flex justify-between border-b border-gray-700 pb-2">
              <span className="text-gray-400">Membership Points</span>
              <span className="font-semibold text-amber-400">320 pts</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Expires On</span>
              <span className="font-semibold text-white">{user.membershipExpiry}</span>
            </div>
          </div>
          <div className="mt-6 border-t border-gray-700 pt-4">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Premium Benefits</h3>
            <ul className="space-y-2">
              {user.benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-sm text-gray-200">
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex-grow"></div>
           <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full mt-6 bg-amber-600/80 text-white font-bold py-2 px-4 rounded-lg transition-colors hover:bg-amber-600"
            >
                Upgrade Membership
            </motion.button>
        </motion.div>
      </div>

      {/* Transaction History */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-300 mb-4">Transaction History</h2>
        <div className="bg-gray-800/50 rounded-2xl shadow-lg overflow-hidden">
          <ul className="divide-y divide-gray-700">
            {PAYMENT_HISTORY.map((transaction, index) => (
              <motion.li
                key={transaction.id}
                className="px-4 sm:px-6 py-4 flex items-center justify-between hover:bg-gray-700/50 transition-colors"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0, transition: { delay: index * 0.1 + 0.5 } }}
              >
                <div className="flex items-center gap-4">
                  <div className="hidden sm:block p-2 bg-emerald-500/20 rounded-full">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">{transaction.locationName}</p>
                    <p className="text-sm text-gray-400">{transaction.date}</p>
                  </div>
                </div>
                <div className="text-right">
                    <p className="font-semibold text-white">₹{transaction.amount.toLocaleString('en-IN')}</p>
                    <p className={`text-sm font-medium ${transaction.status === 'Completed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {transaction.status}
                    </p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default UserProfile;