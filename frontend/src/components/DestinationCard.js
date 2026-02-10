
const DestinationCard = ({ place }) => {
  return (
    <div>
      <Link to={`/place/${place._id || place.name.replace(/\s+/g, '-').toLowerCase()}`}>
        <div className="relative rounded-2xl overflow-hidden cursor-pointer group transition-transform duration-300">
          <div className="absolute inset-0 bg-gradient-to-br from-teal-300/40 via-white/60 to-blue-200/40 backdrop-blur-xl z-10"></div>
          <img src={place.imageUrl} alt={place.name} className="w-full h-80 object-cover z-0 transition-transform duration-500" />
          <div className="relative z-20 p-5 flex flex-col justify-between h-40">
            <h3 className="text-xl font-bold text-gray-900 drop-shadow-lg mb-2">{place.name}</h3>
            <p className="text-gray-700 text-base font-medium mb-2 line-clamp-2">{place.description}</p>
            <button className="mt-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-teal-400 text-white text-lg font-bold shadow-xl border-2 border-white/70 hover:from-teal-400 hover:to-blue-600 hover:shadow-2xl transition-all duration-300 ease-in-out backdrop-blur-md">Explore</button>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default DestinationCard;