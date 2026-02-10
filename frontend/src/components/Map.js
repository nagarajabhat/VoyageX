import React, { useEffect, useRef } from 'react'; // Removed unused useState import
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import PropTypes from 'prop-types';

// Fix for default marker icon issue (keep this)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Internal component to handle map resizing using the useMap hook
function MapResizer() {
  const map = useMap(); // Get the map instance from context
  useEffect(() => {
    // Invalidate size shortly after component mounts or map instance changes
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100); // 100ms delay

    // Add resize listener for window resizing
    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);

    // Cleanup function
    return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', handleResize);
    };
  }, [map]); // Dependency on map instance

  return null; // This component doesn't render anything itself
}

const Map = ({ center, markerPosition, routeCoordinates, placeName }) => {
  const position = center || [51.505, -0.09];
  const isValidMarkerPosition = Array.isArray(markerPosition) && markerPosition.length === 2 && !isNaN(markerPosition[0]) && !isNaN(markerPosition[1]);

  // REMOVED: mapInstance state managed by useState
  const mapContainerRef = useRef(null); // Keep ref if needed for direct DOM access, otherwise optional

  return (
    // Ensure the container has explicit dimensions via className or style
    <div ref={mapContainerRef} style={{ position: 'relative', zIndex: 1, height: '100%', width: '100%' }}>
      <MapContainer
        center={position}
        zoom={13}
        style={{ height: '100%', width: '100%' }} // Map takes dimensions of parent
        scrollWheelZoom={true} // Enable scroll wheel/touchpad zoom
        // REMOVED: whenCreated prop
      >
        {/* Add the MapResizer component */}
        <MapResizer />

        <TileLayer
          attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {isValidMarkerPosition && (
          <Marker position={markerPosition}>
            <Popup>{placeName || 'Selected Location'}</Popup>
          </Marker>
        )}
        {Array.isArray(routeCoordinates) && routeCoordinates.length > 0 && (
          <Polyline pathOptions={{ color: 'blue' }} positions={routeCoordinates} />
        )}
      </MapContainer>
    </div>
  );
};

// PropTypes (Unchanged)
Map.propTypes = {
  center: PropTypes.arrayOf(PropTypes.number),
  markerPosition: PropTypes.arrayOf(PropTypes.number),
  routeCoordinates: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)),
  placeName: PropTypes.string,
};
Map.defaultProps = {
  center: [51.505, -0.09],
  markerPosition: null,
  routeCoordinates: null,
  placeName: 'Selected Location',
};

export default Map;